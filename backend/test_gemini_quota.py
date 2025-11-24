import os
from dotenv import load_dotenv
from google import genai

def main():
    load_dotenv(".env.local")
    api_key = os.getenv("GOOGLE_API_KEY")

    if not api_key:
        print("GOOGLE_API_KEY not found in .env.local")
        return

    print(f"Using API Key: {api_key[:5]}...{api_key[-5:]}")
    
    client = genai.Client(api_key=api_key, http_options={"api_version": "v1beta"})
    
    model_name = "gemini-2.5-flash"
    print(f"Attempting to generate content with model: {model_name}")

    try:
        response = client.models.generate_content(
            model=model_name,
            contents="Hello, are you working?"
        )
        print("Success! Response:")
        print(response.text)
    except Exception as e:
        print("\nError occurred:")
        print(e)

if __name__ == "__main__":
    main()
