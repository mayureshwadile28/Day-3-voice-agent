
import os
import asyncio
from dotenv import load_dotenv
from livekit.plugins import google
from livekit.agents import llm

load_dotenv(".env.local")

async def test_key():
    api_key = os.getenv("GOOGLE_API_KEY")
    print(f"Testing API Key: {api_key[:10]}...")
    
    try:
        model = google.LLM(
            model="gemini-2.5-flash",
            api_key=api_key
        )
        
        chat_ctx = llm.ChatContext()
        chat_ctx.messages.append(
            llm.ChatMessage(
                role=llm.ChatRole.USER,
                content="Hello, are you working?"
            )
        )
        
        stream = await model.chat(chat_ctx)
        
        print("Response from Gemini:")
        async for chunk in stream:
            if chunk.choices:
                print(chunk.choices[0].delta.content or "", end="", flush=True)
        print("\n\nSUCCESS: API Key is working!")
        
    except Exception as e:
        print(f"\n\nFAILURE: API Key failed. Error: {e}")

if __name__ == "__main__":
    asyncio.run(test_key())
