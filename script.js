const API_KEY = "6e1d3c0548d4fba0979ad5e44df522d4"; // Replace with your OpenWeatherMap API key
const CURRENT_WEATHER_URL = "https://api.openweathermap.org/data/2.5/weather";
const FORECAST_URL = "https://api.openweathermap.org/data/2.5/forecast";

const elements = {
  cityInput: document.getElementById("city-input"),
  searchBtn: document.getElementById("search-btn"),
  locationBtn: document.getElementById("location-btn"),
  weatherCard: document.getElementById("weather-card"),
  forecastSection: document.getElementById("forecast-section"),
  forecastCards: document.getElementById("forecast-cards"),
  location: document.getElementById("weather-location"),
  description: document.getElementById("weather-description"),
  temp: document.getElementById("weather-temp"),
  feels: document.getElementById("weather-feels"),
  humidity: document.getElementById("weather-humidity"),
  wind: document.getElementById("weather-wind"),
  condition: document.getElementById("weather-condition"),
  icon: document.getElementById("weather-icon"),
};

function buildApiUrl(url, params) {
  const query = new URLSearchParams({ ...params, appid: API_KEY, units: "metric" });
  return `${url}?${query}`;
}

async function fetchCurrentWeather(params) {
  const response = await fetch(buildApiUrl(CURRENT_WEATHER_URL, params));
  if (!response.ok) {
    const payload = await response.json().catch(() => ({}));
    throw new Error(payload.message || `Unable to fetch current weather (${response.status}).`);
  }
  return response.json();
}

async function fetchForecast(params) {
  const response = await fetch(buildApiUrl(FORECAST_URL, params));
  if (!response.ok) {
    const payload = await response.json().catch(() => ({}));
    throw new Error(payload.message || `Unable to fetch forecast (${response.status}).`);
  }
  return response.json();
}

function getDailyForecasts(forecastData) {
  const daily = [];
  const grouped = {};

  forecastData.list.forEach((item) => {
    const date = item.dt_txt.split(" ")[0];
    if (!grouped[date]) grouped[date] = [];
    grouped[date].push(item);
  });

  Object.values(grouped).forEach((items) => {
    const midday = items.find((item) => item.dt_txt.includes("12:00:00")) || items[0];
    daily.push(midday);
  });

  return daily.slice(0, 5);
}

function setBackground(weatherMain) {
  document.body.className = "min-h-screen text-slate-100 transition-colors duration-700";

  if (!weatherMain) return;

  const weatherClass = weatherMain.toLowerCase();
  if (weatherClass.includes("clear")) {
    document.body.classList.add("weather-clear");
  } else if (weatherClass.includes("cloud")) {
    document.body.classList.add("weather-clouds");
  } else if (weatherClass.includes("rain") || weatherClass.includes("drizzle") || weatherClass.includes("thunderstorm")) {
    document.body.classList.add("weather-rain");
  } else if (weatherClass.includes("snow")) {
    document.body.classList.add("weather-snow");
  } else if (weatherClass.includes("mist") || weatherClass.includes("fog") || weatherClass.includes("haze")) {
    document.body.classList.add("weather-mist");
  } else {
    document.body.classList.add("weather-clouds");
  }
}

function showWeatherCard() {
  elements.weatherCard.classList.remove("opacity-0");
  elements.forecastSection.classList.remove("opacity-0");
}

function renderCurrentWeather(data) {
  const { name, sys, weather, main, wind } = data;
  const weatherItem = weather[0] || {};

  elements.location.textContent = `${name}, ${sys.country}`;
  elements.description.textContent = weatherItem.description?.toUpperCase() || "";
  elements.temp.textContent = `${Math.round(main.temp)}°C`;
  elements.feels.textContent = `${Math.round(main.feels_like)}°C`;
  elements.humidity.textContent = `${main.humidity}%`;
  elements.wind.textContent = `${Math.round(wind.speed)} m/s`;
  elements.condition.textContent = weatherItem.main || "Unknown";
  elements.icon.src = `https://openweathermap.org/img/wn/${weatherItem.icon}@4x.png`;
  elements.icon.alt = weatherItem.description || "Weather";

  setBackground(weatherItem.main);
  showWeatherCard();
}

function renderForecast(forecastData) {
  const daily = getDailyForecasts(forecastData);
  elements.forecastCards.innerHTML = daily
    .map((item) => {
      const date = new Date(item.dt * 1000);
      return `
      <article class="rounded-xl sm:rounded-3xl bg-slate-950/70 p-3 sm:p-5 text-center shadow-lg shadow-slate-900/20">
        <p class="text-xs uppercase tracking-[0.22em] text-slate-400">${date.toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" })}</p>
        <img src="https://openweathermap.org/img/wn/${item.weather[0].icon}@2x.png" alt="${item.weather[0].description}" class="mx-auto mt-2 sm:mt-4 h-12 w-12 sm:h-20 sm:w-20" />
        <p class="mt-1 sm:mt-3 text-slate-100 text-xs sm:text-base">${item.weather[0].main}</p>
        <p class="mt-1 sm:mt-2 text-lg sm:text-2xl font-semibold">${Math.round(item.main.temp)}°C</p>
      </article>
    `;
    })
    .join("");
}

async function updateWeatherByCity(city) {
  try {
    const current = await fetchCurrentWeather({ q: city });
    const forecast = await fetchForecast({ q: city });
    renderCurrentWeather(current);
    renderForecast(forecast);
  } catch (error) {
    alert(error.message);
  }
}

async function updateWeatherByCoords(lat, lon) {
  try {
    const current = await fetchCurrentWeather({ lat, lon });
    const forecast = await fetchForecast({ lat, lon });
    renderCurrentWeather(current);
    renderForecast(forecast);
  } catch (error) {
    alert(error.message);
  }
}

function requestCurrentLocation() {
  if (!navigator.geolocation) {
    alert("Geolocation is not supported by your browser.");
    return;
  }

  navigator.geolocation.getCurrentPosition(
    (position) => {
      updateWeatherByCoords(position.coords.latitude, position.coords.longitude);
    },
    () => {
      alert("Unable to retrieve your location. Please allow location permissions and try again.");
    }
  );
}

function init() {
  elements.searchBtn.addEventListener("click", () => {
    const city = elements.cityInput.value.trim();
    if (!city) return;
    updateWeatherByCity(city);
    elements.cityInput.value = "";
  });

  elements.cityInput.addEventListener("keyup", (event) => {
    if (event.key === "Enter") {
      const city = elements.cityInput.value.trim();
      if (!city) return;
      updateWeatherByCity(city);
      elements.cityInput.value = "";
    }
  });

  elements.locationBtn.addEventListener("click", requestCurrentLocation);

  // Optional: load default weather at startup for a common location
  updateWeatherByCity("New York");
}

init();
