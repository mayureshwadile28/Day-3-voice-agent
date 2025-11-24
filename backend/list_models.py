import os
from dotenv import load_dotenv
from google import genai

def main():
    load_dotenv(".env.local")
    api_key = os.getenv("GOOGLE_API_KEY")
    
    print(f"Using API Key: {api_key[:5]}...{api_key[-5:]}")
    
    client = genai.Client(api_key=api_key, http_options={"api_version": "v1beta"})
    
    print("\nListing all available models for v1beta API:")
    print("=" * 60)
    
    try:
        models = client.models.list()
        for model in models:
            if "gemini" in model.name.lower():
                print(f"Model: {model.name}")
    except Exception as e:
        print(f"Error: {e}")

if __name__ == "__main__":
    main()
