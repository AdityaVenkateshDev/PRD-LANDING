import os
from dotenv import load_dotenv
from google import genai
from google.genai import types

load_dotenv()

api_key = os.getenv("GEMINI_API_KEY")
if not api_key:
    raise RuntimeError("GEMINI_API_KEY not found. Set it in backend/.env")

client = genai.Client(api_key=api_key)
print('Client initialized')
try:
    response = client.models.generate_content(
        model='gemini-2.5-flash',
        contents='test',
        config=types.GenerateContentConfig(
            response_mime_type='application/json'
        )
    )
    print(response.text)
except Exception as e:
    import traceback
    traceback.print_exc()
