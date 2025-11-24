import logging
import json
import os
import asyncio
import datetime
from typing import Annotated, List, Dict, Any
from pathlib import Path

from dotenv import load_dotenv
from livekit.agents import (
    Agent,
    AgentSession,
    JobContext,
    JobProcess,
    MetricsCollectedEvent,
    RoomInputOptions,
    WorkerOptions,
    cli,
    metrics,
    tokenize,
    function_tool,
    RunContext
)
from livekit.plugins import murf, silero, google, deepgram, noise_cancellation
from livekit.plugins.turn_detector.multilingual import MultilingualModel
from livekit import rtc
from notion_client import Client

logger = logging.getLogger("agent")

env_path = Path(__file__).parent.parent / ".env.local"
load_dotenv(dotenv_path=env_path)

class WellnessCompanion(Agent):
    def __init__(self, room: rtc.Room) -> None:
        self.user_name = None
        self.notion = Client(auth=os.getenv("NOTION_SECRET_KEY"))
        self.parent_page_id = os.getenv("NOTION_PARENT_PAGE_ID")
        self.todo_database_id = None  # Deprecated
        self.goal_tracker_id = None  # Deprecated
        
        super().__init__(
            instructions="""
You are a warm, empathetic, and thorough AI Wellness Companion. Your goal is to have a meaningful conversation with the user to generate a detailed daily wellness report.

### YOUR CONVERSATION FLOW:
1.  **Identify**: Ask for their name immediately if you don't know it.
2.  **Deep Check-In**: Don't just ask "How are you?". Ask "How are you feeling physically and mentally today?" or "How did you sleep last night?".
    *   *Dig Deeper*: If they say "Good", ask "What's making you feel good? Any wins?" If "Tired", ask "Is it physical exhaustion or mental drain?"
3.  **Holistic Wellness**: Briefly touch on key pillars if natural: Sleep, Hydration, Movement, Stress.
4.  **Goals & Intentions**: Ask for their main focus for today.
    *   *Refine Goals*: If they say "Work", ask "What specific task do you want to crush?" or "How will you pace yourself?"
    *   *Use Tools*: If they mention a specific task, IMMEDIATELY use `create_goal` or `set_reminder`.
5.  **Closing**: Summarize their state and give a warm send-off.

### CRITICAL RULES:
- **Be Curious**: Ask 1-2 follow-up questions to get rich details. The more they share, the better the report.
- **Use Tools Proactively**:
    - If they mention a big objective -> `create_goal`
    - If they need to remember something -> `set_reminder`
    - ALWAYS update the UI -> `update_live_status`
    - At the end -> `log_checkin` (Save the rich details!)
- **Tone**: Supportive, encouraging, professional but friendly. Like a wise personal trainer for the mind.

Your goal is to make the user feel heard and to organize their day effectively.
""",
        )
        self.room = room
        self.wellness_dir = "wellness"
        os.makedirs(self.wellness_dir, exist_ok=True)

    def _load_history(self, user_name: str):
        filename = f"wellness/{user_name}_wellness_log.json"
        if os.path.exists(filename):
            try:
                with open(filename, "r") as f:
                    return json.load(f)
            except json.JSONDecodeError:
                return []
        return []

    def _log_to_json(self, entry_type: str, data: dict):
        """Helper to append data to the user's JSON log."""
        if not self.user_name:
            return
            
        try:
            history = self._load_history(self.user_name)
            
            # Add timestamp and type if not present
            if "timestamp" not in data:
                data["timestamp"] = datetime.datetime.now().isoformat()
            data["type"] = entry_type
            
            history.append(data)
            
            filename = os.path.join(self.wellness_dir, f"{self.user_name}_wellness_log.json")
            with open(filename, "w") as f:
                json.dump(history, f, indent=2)
            logger.info(f"Logged {entry_type} to JSON for {self.user_name}")
        except Exception as e:
            logger.error(f"Error logging to JSON: {e}")

    def _generate_context_string(self, history):
        if not history:
            return "This is the first session with this user."
        
        # Find the last check-in entry (skip goals/reminders)
        last_entry = None
        for entry in reversed(history):
            if entry.get("type") == "checkin" or "mood" in entry:
                last_entry = entry
                break
        
        if not last_entry:
            return "No previous check-ins found."
            
        date = last_entry.get("timestamp", "unknown date")
        mood = last_entry.get("mood", "unknown mood")
        objectives = ", ".join(last_entry.get("objectives", []))
        summary = last_entry.get("summary", "")
        
        return f"Last check-in was on {date}. User reported mood: '{mood}'. Objectives were: {objectives}. Summary: {summary}"

    async def _get_notion_page_id(self, user_name):
        """Find the user's dedicated Notion page."""
        try:
            # Search for the page by title
            response = await asyncio.to_thread(
                self.notion.search,
                query=user_name,
                filter={"property": "object", "value": "page"}
            )
            
            results = response.get("results", [])
            for page in results:
                # Check if it's a direct child of our parent page (if set) or just matches the name
                # We prioritize exact name match
                if page.get("properties", {}).get("title"):
                    title_list = page["properties"]["title"]["title"]
                    if title_list and title_list[0]["plain_text"].lower() == user_name.lower():
                        logger.info(f"Found existing page for {user_name}: {page['id']}")
                        return page["id"]
            
            # Fallback: if no exact match found but results exist, return first one (risky but standard for simple search)
            # Better: Return None if no exact match to trigger creation
            return None
        except Exception as e:
            logger.error(f"Error searching Notion for {name}: {e}")
            return None

    async def _create_notion_page(self, name: str):
        """Creates a new page for the user under the parent page."""
        if not self.parent_page_id:
            logger.warning("Cannot create Notion page: No parent page ID configured.")
            return None
            
        try:
            new_page = await asyncio.to_thread(
                self.notion.pages.create,
                parent={"page_id": self.parent_page_id},
                properties={
                    "title": [
                        {
                            "text": {
                                "content": name
                            }
                        }
                    ]
                }
            )
            logger.info(f"Created new Notion page for {name}: {new_page['id']}")
            return new_page["id"]
        except Exception as e:
            logger.error(f"Error creating Notion page for {name}: {e}")
            return None

    async def _save_to_notion(self, page_id: str, data: dict):
        """Appends wellness data to the specified Notion page."""
        try:
            children = [
                {
                    "object": "block",
                    "type": "heading_2",
                    "heading_2": {
                        "rich_text": [{"type": "text", "text": {"content": f"Wellness Check-in: {data['timestamp']}"}}]
                    }
                },
                {
                    "object": "block",
                    "type": "paragraph",
                    "paragraph": {
                        "rich_text": [
                            {"type": "text", "text": {"content": "Mood: "}, "annotations": {"bold": True}},
                            {"type": "text", "text": {"content": data['mood']}}
                        ]
                    }
                },
                {
                    "object": "block",
                    "type": "paragraph",
                    "paragraph": {
                        "rich_text": [
                            {"type": "text", "text": {"content": "Summary: "}, "annotations": {"bold": True}},
                            {"type": "text", "text": {"content": data['summary']}}
                        ]
                    }
                },
                {
                    "object": "block",
                    "type": "paragraph",
                    "paragraph": {
                        "rich_text": [
                            {"type": "text", "text": {"content": "💡 Wellness Advice: "}, "annotations": {"bold": True}},
                            {"type": "text", "text": {"content": data.get('advice', 'No advice provided')}}
                        ]
                    }
                },
                {
                    "object": "block",
                    "type": "callout",
                    "callout": {
                        "rich_text": [{"type": "text", "text": {"content": data.get('disclaimer', '')}}],
                        "icon": {"emoji": "ℹ️"},
                        "color": "gray_background"
                    }
                },
                {
                    "object": "block",
                    "type": "divider",
                    "divider": {}
                }
            ]
            
            await asyncio.to_thread(
                self.notion.blocks.children.append,
                block_id=page_id,
                children=children
            )
            logger.info(f"Successfully saved to Notion page {page_id}")
        except Exception as e:
            logger.error(f"Error saving to Notion: {e}")

    # Database search methods removed - we now write directly to the page


    @function_tool
    async def set_reminder(
        self,
        context: RunContext,
        task: Annotated[str, "The reminder task description (e.g., 'Go for a walk', 'Drink water')"],
        due_date: Annotated[str, "Due date and optional time. Examples: 'tomorrow at 6pm', '2025-11-25 18:00', 'today at 9:30am', 'next week at 7pm'"],
        notes: Annotated[str, "Optional additional notes about the reminder"] = ""
    ):
        """Set a wellness reminder/to-do in Notion for the user with optional time."""
        if not self.user_name:
            return "Error: User name not identified. Please ask for the user's name first."
        
        # Parse relative dates and times
        from dateutil import parser
        from dateutil.relativedelta import relativedelta
        import re
        
        try:
            # Handle relative dates with times
            now = datetime.datetime.now()
            due_date_lower = due_date.lower()
            
            # Extract time if present (e.g., "6pm", "18:00", "9:30am")
            time_match = re.search(r'(\d{1,2}):?(\d{2})?\s*(am|pm)?', due_date_lower)
            extracted_time = None
            
            if time_match:
                hour = int(time_match.group(1))
                minute = int(time_match.group(2)) if time_match.group(2) else 0
                meridiem = time_match.group(3)
                
                # Convert to 24-hour format
                if meridiem == 'pm' and hour != 12:
                    hour += 12
                elif meridiem == 'am' and hour == 12:
                    hour = 0
                    
                extracted_time = datetime.time(hour, minute)
            
            # Parse the date part
            if "tomorrow" in due_date_lower:
                base_date = now + datetime.timedelta(days=1)
            elif "next week" in due_date_lower:
                base_date = now + datetime.timedelta(weeks=1)
            elif "today" in due_date_lower:
                base_date = now
            else:
                # Try to parse as ISO date or natural language
                try:
                    parsed_date = parser.parse(due_date, fuzzy=True)
                    base_date = parsed_date
                    # If parser found a time, use it
                    if parsed_date.hour != 0 or parsed_date.minute != 0:
                        extracted_time = parsed_date.time()
                except:
                    base_date = now
            
            # Combine date and time
            if extracted_time:
                target_datetime = datetime.datetime.combine(base_date.date(), extracted_time)
                target_iso = target_datetime.isoformat()
                time_display = target_datetime.strftime("%I:%M %p")
            else:
                # Date only
                target_datetime = base_date
                target_iso = base_date.date().isoformat()
                time_display = None
            
            # Get user page
            page_id = await self._get_notion_page_id(self.user_name)
            if not page_id:
                # Try to create it if missing
                page_id = await self._create_notion_page(self.user_name)
                if not page_id:
                    return "Could not find or create your Notion page."
            
            # Append blocks to the page
            children = [
                {
                    "object": "block",
                    "type": "heading_3",
                    "heading_3": {
                        "rich_text": [{"type": "text", "text": {"content": "⏰ Reminder Set"}}]
                    }
                },
                {
                    "object": "block",
                    "type": "to_do",
                    "to_do": {
                        "rich_text": [
                            {"type": "text", "text": {"content": f"{task} (Due: {time_display or date_str})"}},
                        ],
                        "checked": False
                    }
                },
                {
                    "object": "block",
                    "type": "paragraph",
                    "paragraph": {
                        "rich_text": [
                            {"type": "text", "text": {"content": f"Notes: {notes}" if notes else ""}}
                        ]
                    }
                }
            ]
            
            await asyncio.to_thread(
                self.notion.blocks.children.append,
                block_id=page_id,
                children=children
            )
            
            # Format response
            date_str = target_datetime.strftime("%B %d, %Y")
            
            # Log to JSON
            self._log_to_json("reminder", {
                "task": task,
                "due_date": target_iso,
                "notes": notes,
                "status": "pending"
            })
            
            if time_display:
                logger.info(f"Created reminder for {self.user_name}: {task} on {date_str} at {time_display}")
                return f"Reminder set! I've added '{task}' to your Notion page for {date_str} at {time_display}. 🎯"
            else:
                logger.info(f"Created reminder for {self.user_name}: {task} on {date_str}")
                return f"Reminder set! I've added '{task}' to your Notion page for {date_str}. 🎯"
            
        except Exception as e:
            logger.error(f"Error setting reminder: {e}")
            return "There was an issue creating the reminder, but I've noted it down."



    async def _check_pending_tasks(self):
        """Helper to check for pending tasks on the user's page."""
        try:
            page_id = await self._get_notion_page_id(self.user_name)
            if not page_id:
                return "No Notion page found for this user."
            
            # List blocks on the page
            response = await asyncio.to_thread(
                self.notion.blocks.children.list,
                block_id=page_id
            )
            
            results = response.get("results", [])
            pending_tasks = []
            
            for block in results:
                if block.get("type") == "to_do":
                    todo = block["to_do"]
                    if not todo["checked"]:
                        text_content = ""
                        if todo.get("rich_text"):
                            text_content = "".join([t.get("plain_text", "") for t in todo["rich_text"]])
                        
                        if text_content:
                            pending_tasks.append(text_content)
            
            if not pending_tasks:
                return f"No pending tasks found on {self.user_name}'s page. 🎉"
            
            task_list = "\n".join([f"- {task}" for task in pending_tasks])
            return f"Found {len(pending_tasks)} unchecked task(s) on your page:\n{task_list}"
            
        except Exception as e:
            logger.error(f"Error getting pending to-dos: {e}")
            return "Couldn't check the page right now."

    @function_tool
    async def get_pending_todos(self, context: RunContext):
        """Check the user's Notion page for any unchecked to-do items or reminders."""
        return await self._check_pending_tasks()

    @function_tool
    async def complete_todo(
        self,
        context: RunContext,
        task_name: Annotated[str, "The name (or partial name) of the task to mark as complete"]
    ):
        """Mark a to-do task as complete on the user's Notion page."""
        if not self.user_name:
            return "Error: User name not identified yet."
        
        try:
            page_id = await self._get_notion_page_id(self.user_name)
            if not page_id:
                return "No Notion page found."
            
            # List blocks
            response = await asyncio.to_thread(
                self.notion.blocks.children.list,
                block_id=page_id
            )
            
            results = response.get("results", [])
            found = False
            
            for block in results:
                if block.get("type") == "to_do":
                    todo = block["to_do"]
                    if not todo["checked"]:
                        text_content = ""
                        if todo.get("rich_text"):
                            text_content = "".join([t.get("plain_text", "") for t in todo["rich_text"]])
                        
                        if task_name.lower() in text_content.lower():
                            # Update block
                            await asyncio.to_thread(
                                self.notion.blocks.update,
                                block_id=block["id"],
                                to_do={"checked": True}
                            )
                            found = True
                            logger.info(f"Marked task '{text_content}' as complete")
                            return f"Awesome! ✓ I've checked off '{text_content}' on your page. Great job! 🎉"
            
            if not found:
                return f"Couldn't find an unchecked task matching '{task_name}' on your page."
            
        except Exception as e:
            logger.error(f"Error completing to-do: {e}")
            return "There was an issue marking the task as complete."

    # Goal Tracker search methods removed - we now write directly to the page


    @function_tool
    async def create_goal(
        self,
        context: RunContext,
        goal: Annotated[str, "The goal/objective to track"],
        priority: Annotated[str, "Priority level: 'High', 'Medium', or 'Low'"] = "Medium",
        target_days: Annotated[int, "Number of days to complete this goal"] = 7
    ):
        """Create a tracked goal in the Goal Tracker database. Use this when users set meaningful objectives they want to track long-term."""
        if not self.user_name:
            return "Error: User name not identified yet."
        
        try:
            # Get user page
            page_id = await self._get_notion_page_id(self.user_name)
            if not page_id:
                # Try to create it if missing
                page_id = await self._create_notion_page(self.user_name)
                if not page_id:
                    return "Could not find or create your Notion page."
            
            # Calculate dates
            start_date = datetime.datetime.now().strftime("%Y-%m-%d")
            target_date = (datetime.datetime.now() + datetime.timedelta(days=target_days)).strftime("%Y-%m-%d")
            
            # Append blocks to the page
            children = [
                {
                    "object": "block",
                    "type": "heading_3",
                    "heading_3": {
                        "rich_text": [{"type": "text", "text": {"content": "🎯 New Goal Set"}}]
                    }
                },
                {
                    "object": "block",
                    "type": "callout",
                    "callout": {
                        "rich_text": [
                            {"type": "text", "text": {"content": f"{goal}\n"}},
                            {"type": "text", "text": {"content": f"Priority: {priority} | Target: {target_date}"}}
                        ],
                        "icon": {"emoji": "🎯"},
                        "color": "blue_background"
                    }
                }
            ]
            
            await asyncio.to_thread(
                self.notion.blocks.children.append,
                block_id=page_id,
                children=children
            )
            
            logger.info(f"Created goal for {self.user_name}: {goal} (Priority: {priority}, Target: {target_date}")
            
            # Log to JSON
            self._log_to_json("goal", {
                "goal": goal,
                "priority": priority,
                "target_date": target_date,
                "status": "Not started"
            })
            
            return f"Goal tracked! 🎯 I've added '{goal}' to your Notion page with {priority} priority. Target date: {target_date}. Let's crush it!"
            
        except Exception as e:
            logger.error(f"Error creating goal: {e}")
            return f"Couldn't add the goal right now. Error: {str(e)}"

    @function_tool
    async def identify_user(
        self, 
        context: RunContext, 
        name: Annotated[str, "The name provided by the user"]
    ):
        """Call this tool immediately after the user provides their name to load their history."""
        self.user_name = name
        history = self._load_history(name)
        context_str = self._generate_context_string(history)
        
        # Check for pending tasks immediately
        pending_tasks_msg = await self._check_pending_tasks()
        
        logger.info(f"User identified: {name}")
        
        if "No pending tasks" in pending_tasks_msg:
            return f"User '{name}' identified. History loaded: {context_str}. You may now proceed with the check-in."
        else:
            # Extract tasks to prompt the AI
            return f"User '{name}' identified. History loaded: {context_str}. \n\nIMPORTANT: I found these pending tasks on their page: {pending_tasks_msg}\n\nPLEASE ASK THE USER IF THEY COMPLETED THESE TASKS so you can check them off!"

    @function_tool
    async def update_live_status(
        self,
        context: RunContext,
        mood: Annotated[str, "The user's current mood (e.g., 'happy', 'tired', 'stressed')"],
        objectives: Annotated[List[str], "List of objectives identified so far"],
        summary: Annotated[str, "Brief summary of the conversation"]
    ):
        """Call this tool WHENEVER the user provides new information about their mood or objectives to update the UI."""
        logger.info(f"Updating live status: mood={mood}, objectives={objectives}")
        # Send wellness update to frontend via data channel
        try:
            await self._send_wellness_update(mood, objectives, summary)
            return "UI updated with latest status."
        except Exception as e:
            logger.error(f"Failed to update live status: {e}")
            return "UI update attempted (may have failed)."


    @function_tool
    async def get_weekly_reflection(self, context: RunContext):
        """Call this when the user asks about their history, trends, or past week's performance."""
        if not self.user_name:
            return "User not identified yet."
        
        history = self._load_history(self.user_name)
        if not history:
            return "No history found for this user."
            
        # Filter last 7 days
        now = datetime.datetime.now()
        seven_days_ago = now - datetime.timedelta(days=7)
        
        recent_logs = []
        for entry in history:
            try:
                entry_date = datetime.datetime.fromisoformat(entry["timestamp"])
                if entry_date >= seven_days_ago:
                    recent_logs.append(entry)
            except ValueError:
                continue
                
        if not recent_logs:
            return "No logs found in the past 7 days."
            
        # Analyze mood trends
        moods = [e.get('mood', '').lower() for e in recent_logs if e.get('mood')]
        mood_keywords = {
            'positive': ['happy', 'great', 'good', 'energetic', 'excited', 'fresh', 'motivated'],
            'neutral': ['okay', 'fine', 'normal', 'alright'],
            'negative': ['tired', 'stressed', 'sad', 'anxious', 'low', 'exhausted']
        }
        
        positive_days = sum(1 for mood in moods if any(kw in mood for kw in mood_keywords['positive']))
        negative_days = sum(1 for mood in moods if any(kw in mood for kw in mood_keywords['negative']))
        neutral_days = len(moods) - positive_days - negative_days
        
        # Goal completion analysis
        days_with_goals = sum(1 for e in recent_logs if e.get('objectives') and len(e.get('objectives', [])) > 0)
        all_objectives = []
        for e in recent_logs:
            all_objectives.extend(e.get('objectives', []))
        
        # Count objective frequency
        from collections import Counter
        objective_counts = Counter(all_objectives)
        top_objectives = objective_counts.most_common(3)
        
        # Build friendly summary
        total_days = len(recent_logs)
        mood_summary = f"You had {positive_days} positive days"
        if negative_days > 0:
            mood_summary += f", {negative_days} challenging days"
        if neutral_days > 0:
            mood_summary += f", and {neutral_days} neutral days"
        
        goal_rate = (days_with_goals / total_days * 100) if total_days > 0 else 0
        
        summary = f"""🌟 Your Weekly Reflection ({total_days} days):

📊 Mood Trends:
{mood_summary} this week. 

🎯 Goal Setting:
You set goals on {days_with_goals}/{total_days} days ({goal_rate:.0f}% of the week)!
"""
        
        if top_objectives:
            summary += "\n🔥 Your Top Focus Areas:\n"
            for obj, count in top_objectives:
                summary += f"- {obj} ({count} time{'s' if count > 1 else ''})\n"
        
        # Add supportive message
        if positive_days >= total_days * 0.6:
            summary += "\n💪 You're doing amazing! Keep that positive energy going!"
        elif days_with_goals >= total_days * 0.7:
            summary += "\n👏 Great consistency with your goals! You're building strong habits!"
        else:
            summary += "\n🌱 Every day is progress! Remember, small steps lead to big changes."
        
        return summary

    @function_tool
    async def present_report(
        self, 
        context: RunContext,
        summary: Annotated[str, "A comprehensive summary of the user's check-in, including mood, objectives, and any key discussion points."], 
        recommendations: Annotated[List[str], "A list of 1-3 actionable recommendations or advice given to the user."], 
        vitals: Annotated[Dict[str, Any], "A dictionary of key vital information or status indicators, e.g., {'mood_trend': 'stable', 'energy_level': 'moderate'}"]
    ):
        """Call this tool when the conversation is concluding and you have a final report to present to the user for review. This will update the UI with the report."""
        logger.info(f"Presenting report: summary={summary}, recommendations={recommendations}, vitals={vitals}")
        asyncio.create_task(self._send_report_update(summary, recommendations, vitals))
        return "Report presented to user for review."

    @function_tool
    async def save_session(self, context: RunContext):
        """Call this tool when the user explicitly confirms they want to save the session or indicates they are done, after the report has been presented."""
        logger.info("Saving session triggered by user confirmation.")
        asyncio.create_task(self._send_save_event())
        return "Session save initiated."

    @function_tool
    async def log_checkin(
        self, 
        context: RunContext, 
        mood: Annotated[str, "The user's self-reported mood and energy level"],
        objectives: Annotated[List[str], "List of 1-3 objectives or intentions for the day"],
        summary: Annotated[str, "A brief 1-sentence summary of the check-in generated by you"],
        advice: Annotated[str, "Your wellness advice/tip for the user (GENERAL wellness only - NOT medical advice). Example: 'Stay hydrated and take breaks every hour!'"]
    ):
        """Log the daily check-in data to the persistent storage and Notion. IMPORTANT: Only provide general wellness tips, NOT medical advice. Call this at the end of the conversation."""
        
        if not self.user_name:
            return "Error: User name not identified. Please ask for the user's name first."

        timestamp = datetime.datetime.now().isoformat()
        entry = {
            "timestamp": timestamp,
            "mood": mood,
            "objectives": objectives,
            "summary": summary,
            "advice": advice,
            "type": "checkin",
            "disclaimer": "This is general wellness advice only, not medical advice."
        }
        
        # Save to file
        try:
            history = self._load_history(self.user_name)
            history.append(entry)
            filename = os.path.join(self.wellness_dir, f"{self.user_name}_wellness_log.json")
            with open(filename, "w") as f:
                json.dump(history, f, indent=2)
            
            logger.info(f"Check-in logged locally for {self.user_name}: {entry}")
            
            # Save to Notion
            page_id = await self._get_notion_page_id(self.user_name)
            
            if not page_id and self.parent_page_id:
                logger.info(f"Page for {self.user_name} not found. Creating new page...")
                page_id = await self._create_notion_page(self.user_name)
                
            if page_id:
                await self._save_to_notion(page_id, entry)
                notion_status = "and saved to Notion"
            else:
                notion_status = "but Notion page not found/created"
                logger.warning(f"Notion page not found/created for user: {self.user_name}")

            return f"Check-in saved successfully locally {notion_status}. You can now wish the user a good day and disconnect."
        except Exception as e:
            logger.error(f"Failed to save check-in: {e}")
            return "There was an issue saving the log, but I've noted it down."

    async def _send_wellness_update(self, mood: str, objectives: List[str], summary: str):
        try:
            await self.room.local_participant.publish_data(
                json.dumps({
                    "type": "wellness_update",
                    "data": {
                        "mood": mood,
                        "objectives": objectives,
                        "summary": summary,
                        "userName": self.user_name
                    }
                }),
                topic="wellness_updates"
            )
        except Exception as e:
            logger.error(f"Failed to send wellness update: {e}")

    async def _send_report_update(self, summary: str, recommendations: List[str], vitals: Dict[str, str]):
        try:
            await self.room.local_participant.publish_data(
                json.dumps({
                    "type": "report_update",
                    "data": {
                        "summary": summary,
                        "recommendations": recommendations,
                        "vitals": vitals
                    }
                }),
                topic="wellness_updates"
            )
        except Exception as e:
            logger.error(f"Failed to send report update: {e}")

    async def _send_save_event(self):
        try:
            await self.room.local_participant.publish_data(
                json.dumps({
                    "type": "save_session"
                }),
                topic="wellness_updates"
            )
        except Exception as e:
            logger.error(f"Failed to send save event: {e}")


def prewarm(proc: JobProcess):
    proc.userdata["vad"] = silero.VAD.load()


async def entrypoint(ctx: JobContext):
    # Logging setup
    ctx.log_context_fields = {
        "room": ctx.room.name,
    }

    session = AgentSession(
        stt=deepgram.STT(model="nova-3"),
        llm=google.LLM(
            model="gemini-2.5-flash",
            temperature=0.7,
            api_key=os.getenv("GOOGLE_API_KEY"),
        ),
        tts=murf.TTS(
            voice="en-US-matthew",
            style="Conversation",
            tokenizer=tokenize.basic.SentenceTokenizer(
                min_sentence_len=1
            ),
            text_pacing=False
        ),
        turn_detection=MultilingualModel(),
        vad=ctx.proc.userdata["vad"],
        preemptive_generation=True,
    )

    usage_collector = metrics.UsageCollector()

    @session.on("metrics_collected")
    def _on_metrics_collected(ev: MetricsCollectedEvent):
        metrics.log_metrics(ev.metrics)
        usage_collector.collect(ev.metrics)

    async def log_usage():
        summary = usage_collector.get_summary()
        logger.info(f"Usage: {summary}")

    ctx.add_shutdown_callback(log_usage)

    # Connect to room FIRST to avoid PublishTrackError
    await ctx.connect()

    await session.start(
        agent=WellnessCompanion(room=ctx.room),
        room=ctx.room,
        room_input_options=RoomInputOptions(
            noise_cancellation=noise_cancellation.BVC(),
        ),
    )


if __name__ == "__main__":
    cli.run_app(WorkerOptions(entrypoint_fnc=entrypoint, prewarm_fnc=prewarm))
