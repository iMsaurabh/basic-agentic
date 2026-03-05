import fetch from "node-fetch";

// fetch() makes HTTP requests to external APIs
// It returns a Promise, so we use await
// .json() parses the response body from JSON string to JS object
export async function getWeather({ city }) {
    const apiKey = process.env.OPENWEATHER_API_KEY;

    // Query parameter auth — key is passed directly in the URL
    // Variation: some APIs use headers instead (we'll see that pattern later)
    const url = `https://api.openweathermap.org/data/2.5/weather?q=${city}&appid=${apiKey}&units=metric`;

    const response = await fetch(url);

    // .ok is true if status code is 200-299, false if 400/401/404/500 etc.
    if (!response.ok) {
        return `Error: Could not get weather for ${city}`;
    }

    const data = await response.json();

    return `Weather in ${city}: ${data.weather[0].description}, Temp: ${data.main.temp}°C, Humidity: ${data.main.humidity}%`;
}