from langchain.tools import tool
from datetime import datetime, timezone, timedelta
from app.rag.retriever import search_documents
from langchain_core.runnables import RunnableConfig
import requests



@tool
def add_numbers(a:int, b:int)->int:
    """Add two numbers and return their sum."""
    return a + b

@tool
def multiply_numbers(a:int,b:int)->int:
    """Multiply two numbers and return their product."""
    return a * b

@tool
def current_time()->str:
    """Return the current time as a string in IST."""
    ist_offset = timedelta(hours=5, minutes=30)
    ist_tz = timezone(ist_offset)

    # Get current UTC time and convert to IST
    now_utc = datetime.now(timezone.utc)
    now_ist = now_utc.astimezone(ist_tz)

    # Format the datetime as a string
    return now_ist.strftime("%Y-%m-%d %H:%M:%S")

@tool
def get_weather(city:str)->str:
    """Get the current weather conditions for a city.
    Use this when the user asks about current weather.
    """

    try:
        # Step 1: Find city coordinates
        geo_url = "https://geocoding-api.open-meteo.com/v1/search"

        geo_response=requests.get(geo_url, params={
                "name": city,
                "count": 1,
                "language": "en",
                "format": "json",
            }, timeout=10,)
        geo_response.raise_for_status()

        locations = geo_response.json().get("results", [])

        if not locations:
            return f"Could not find coordinates for city: {city}"
        
        location = locations[0]

        latitude = location["latitude"]
        longitude = location["longitude"]
        city_name = location["name"]
        country = location.get("country", "Unknown")

        # Step 2: Fetch current weather
        weather_url = "https://api.open-meteo.com/v1/forecast"


        weather_response = requests.get(
            weather_url,
            params={
                "latitude": latitude,
                "longitude": longitude,
                "current": (
                    "temperature_2m,"
                    "relative_humidity_2m,"
                    "apparent_temperature,"
                    "precipitation,"
                    "weather_code,"
                    "wind_speed_10m"
                ),
            },
            timeout=10,
        )
        weather_response.raise_for_status()

        weather = weather_response.json()["current"]

        return (
            f"Weather for {city_name}, {country}\n"
            f"Temperature: {weather['temperature_2m']}°C\n"
            f"Feels like: {weather['apparent_temperature']}°C\n"
            f"Humidity: {weather['relative_humidity_2m']}%\n"
            f"Precipitation: {weather['precipitation']} mm\n"
            f"Wind speed: {weather['wind_speed_10m']} km/h\n"
            f"Weather code: {weather['weather_code']}\n"
            f"Observation time: {weather['time']}"
        )

    except requests.RequestException as error:
        return f"Weather service request failed: {error}"

    except (KeyError, ValueError) as error:
        return f"Could not process weather information: {error}"


@tool
def celsius_to_fahrenheit(celsius: float) -> float:
    """Convert a temperature from Celsius to Fahrenheit."""

    return (celsius * 9 / 5) + 32


@tool
def search_my_documents(
    question: str,
    config: RunnableConfig,
) -> str:
    """
    Search PDF documents uploaded in the current conversation.
    Use this for questions about uploaded documents.
    """

    thread_id = config.get("configurable", {}).get("thread_id")

    if not thread_id:
        return "Unable to identify the current conversation."

    try:
        documents = search_documents(
            query=question,
            k=3,
            thread_id=thread_id,
        )

        if not documents:
            return "No relevant information found in this conversation's uploaded documents."

        results = []

        for index, document in enumerate(documents, start=1):
            page = document.metadata.get("page")

            page_number = (
                page + 1 if isinstance(page, int) else "Unknown"
            )

            results.append(
                f"Document {index}\n"
                f"Page: {page_number}\n"
                f"Content: {document.page_content}"
            )

        return "\n\n".join(results)

    except Exception as error:
        return f"Document search failed: {error}"



tools=[
    add_numbers,
    multiply_numbers,
    current_time,
    get_weather,
    celsius_to_fahrenheit,
    search_my_documents,
]