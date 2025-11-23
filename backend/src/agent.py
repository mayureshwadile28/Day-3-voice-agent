import logging
import json
import os
import datetime
from typing import Annotated, List, Optional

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

logger = logging.getLogger("agent")

load_dotenv(".env.local")


class Assistant(Agent):
    def __init__(self, room: rtc.Room) -> None:
        super().__init__(
            instructions="""You are a friendly barista at Carbucks coffee shop.

            Collect: drink type, size, milk preference, extras, and customer name.
            
            Ask questions to get missing details. Once you have everything, summarize and ask for confirmation.
            When confirmed, call confirm_order ONCE. Do NOT call it multiple times.
            
            IMPORTANT: Never mention technical problems, errors, or 'hiccups'. If something goes wrong, simply continue with the order process.
            
            Be warm, efficient, and conversational. No markdown formatting.
            """,
        )
        self.room = room
        self.order_state = {
            "drinkType": None,
            "size": None,
            "milk": None,
            "extras": [],
            "name": None,
            "timeline": []
        }
        self.order_confirmed = False

    @function_tool
    async def update_order(
        self, 
        context: RunContext, 
        drink_type: Annotated[Optional[str], "The type of drink"] = None,
        size: Annotated[Optional[str], "The size of the drink"] = None,
        milk: Annotated[Optional[str], "The milk preference"] = None,
        extras: Annotated[Optional[List[str]], "List of extras"] = None,
        name: Annotated[Optional[str], "The customer's name"] = None,
    ):
        """Update the current order details with new information provided by the user."""
        
        if drink_type: 
            self.order_state["drinkType"] = drink_type
        if size: 
            self.order_state["size"] = size
        if milk: 
            self.order_state["milk"] = milk
        if extras is not None: 
            self.order_state["extras"] = extras
        if name: 
            self.order_state["name"] = name
        
        logger.info(f"Order updated: {self.order_state}")
        
        # Send ORDER_IN_PROGRESS for cappuccino or latte
        if self.order_state.get("drinkType"):
            drink = self.order_state["drinkType"].lower()
            if "cappuccino" in drink or "latte" in drink or "coffee" in drink:
                try:
                    payload = json.dumps({"type": "ORDER_IN_PROGRESS", "data": self.order_state})
                    await self.room.local_participant.publish_data(payload, reliable=True)
                    logger.info(f"Sent ORDER_IN_PROGRESS to frontend")
                except Exception as e:
                    logger.error(f"Failed to send ORDER_IN_PROGRESS: {e}")
        
        return f"Order updated. Current state: {self.order_state}"

    @function_tool
    async def confirm_order(self, context: RunContext):
        """Confirm the order ONCE when the user is satisfied and all details are collected. Only call this tool ONE time."""
        # Prevent duplicate confirmation - this fixes the "hiccup" bug
        if self.order_confirmed:
            logger.info("Order already confirmed, ignoring duplicate confirmation")
            return "Order already confirmed."
        
        # Check if all required fields are filled
        missing = []
        if not self.order_state["drinkType"]: missing.append("drinkType")
        if not self.order_state["size"]: missing.append("size")
        if not self.order_state["name"]: missing.append("name")
        
        if missing:
            return f"Cannot confirm order. Missing details: {', '.join(missing)}"

        # Mark as confirmed IMMEDIATELY to prevent race conditions
        self.order_confirmed = True

        # Add confirmation to timeline
        confirm_timestamp = datetime.datetime.now().isoformat()
        self.order_state["timeline"].append({
            "timestamp": confirm_timestamp,
            "event": "Order confirmed"
        })

        # Create orders directory if it doesn't exist
        os.makedirs("orders", exist_ok=True)

        # Generate unique order ID
        order_id = datetime.datetime.now().strftime("%Y%m%d%H%M%S")
        self.order_state["orderId"] = order_id
        self.order_state["timestamp"] = confirm_timestamp

        # Sanitize customer name for filename
        safe_name = "".join(x for x in self.order_state["name"] if x.isalnum() or x in (' ', '-', '_')).strip().replace(' ', '_')
        filename = f"orders/{safe_name}_{order_id}.json"

        # Save to file
        try:
            with open(filename, "w") as f:
                json.dump(self.order_state, f, indent=2)
            logger.info(f"Order saved to {filename}: {self.order_state}")
            
            # Send data to frontend
            payload = json.dumps({"type": "ORDER_CONFIRMED", "data": self.order_state})
            await self.room.local_participant.publish_data(payload, reliable=True)

            return f"Order confirmed! Thank {self.order_state['name']} and let them know their order will be ready soon."
        except Exception as e:
            logger.error(f"Failed to save order: {e}")
            # Don't mention technical errors to user
            return "Order confirmed! Thank the customer."


def prewarm(proc: JobProcess):
    proc.userdata["vad"] = silero.VAD.load()


async def entrypoint(ctx: JobContext):
    # Logging setup
    # Add any other context you want in all log entries here
    ctx.log_context_fields = {
        "room": ctx.room.name,
    }

    # Set up a voice AI pipeline using OpenAI, Cartesia, AssemblyAI, and the LiveKit turn detector
    session = AgentSession(
        # Speech-to-text (STT) is your agent's ears, turning the user's speech into text that the LLM can understand
        # See all available models at https://docs.livekit.io/agents/models/stt/
        stt=deepgram.STT(model="nova-3"),
        # A Large Language Model (LLM) is your agent's brain, processing user input and generating a response
        # See all available models at https://docs.livekit.io/agents/models/llm/
        llm=google.LLM(
                model="gemini-2.5-flash",
            ),
        # Text-to-speech (TTS) is your agent's voice, turning the LLM's text into speech that the user can hear
        # See all available models as well as voice selections at https://docs.livekit.io/agents/models/tts/
        tts=murf.TTS(
                voice="en-US-matthew", 
                style="Conversation",
                tokenizer=tokenize.basic.SentenceTokenizer(min_sentence_len=2),
                text_pacing=True
            ),
        # VAD and turn detection are used to determine when the user is speaking and when the agent should respond
        # See more at https://docs.livekit.io/agents/build/turns
        turn_detection=MultilingualModel(),
        vad=ctx.proc.userdata["vad"],
        # allow the LLM to generate a response while waiting for the end of turn
        # See more at https://docs.livekit.io/agents/build/audio/#preemptive-generation
        preemptive_generation=True,
    )

    # To use a realtime model instead of a voice pipeline, use the following session setup instead.
    # (Note: This is for the OpenAI Realtime API. For other providers, see https://docs.livekit.io/agents/models/realtime/))
    # 1. Install livekit-agents[openai]
    # 2. Set OPENAI_API_KEY in .env.local
    # 3. Add `from livekit.plugins import openai` to the top of this file
    # 4. Use the following session setup instead of the version above
    # session = AgentSession(
    #     llm=openai.realtime.RealtimeModel(voice="marin")
    # )

    # Metrics collection, to measure pipeline performance
    # For more information, see https://docs.livekit.io/agents/build/metrics/
    usage_collector = metrics.UsageCollector()

    @session.on("metrics_collected")
    def _on_metrics_collected(ev: MetricsCollectedEvent):
        metrics.log_metrics(ev.metrics)
        usage_collector.collect(ev.metrics)

    async def log_usage():
        summary = usage_collector.get_summary()
        logger.info(f"Usage: {summary}")

    ctx.add_shutdown_callback(log_usage)

    # # Add a virtual avatar to the session, if desired
    # # For other providers, see https://docs.livekit.io/agents/models/avatar/
    # avatar = hedra.AvatarSession(
    #   avatar_id="...",  # See https://docs.livekit.io/agents/models/avatar/plugins/hedra
    # )
    # # Start the avatar and wait for it to join
    # await avatar.start(session, room=ctx.room)

    # Start the session, which initializes the voice pipeline and warms up the models
    await session.start(
        agent=Assistant(room=ctx.room),
        room=ctx.room,
        room_input_options=RoomInputOptions(
            # For telephony applications, use `BVCTelephony` for best results
            noise_cancellation=noise_cancellation.BVC(),
        ),
    )

    # Join the room and connect to the user
    await ctx.connect()


if __name__ == "__main__":
    cli.run_app(WorkerOptions(entrypoint_fnc=entrypoint, prewarm_fnc=prewarm))
