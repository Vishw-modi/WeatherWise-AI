import express from "express";
import axios from "axios";
import cors from "cors";
import dotenv from "dotenv";
import { GoogleGenerativeAI } from "@google/generative-ai";

dotenv.config();
const app = express();
app.use(express.json());
const PORT = 5000;
const AMBEE_API_KEY = process.env.API_KEY;
const GEMINI_API_KEY = process.env.GEMINI_API_KEY;

app.use(cors());

app.get("/api/pollen", async (req, res) => {
  // Endpoint to fetch Pollen data
  try {
    const city = req.query.city;
    if (!city) {
      return res.status(400).json({ error: "City is required" });
    }
    const response = await axios.get(
      `https://api.ambeedata.com/latest/pollen/by-place?place=${city}`,
      {
        headers: {
          "x-api-key": AMBEE_API_KEY,
          "Content-type": "application/json",
        },
      }
    );
    res.json(response.data);
  } catch (error) {
    console.log(
      "Error fetching pollen Data",
      error.response?.data || error.message
    );
    res.status(500).json({ error: "Failed to fetch Pollen data" });
  }
});

app.get("/api/aqi", async (req, res) => {
  // Endpoint to fetch AQI data
  const city = req.query.city;
  if (!city) {
    return res.status(400).json({ error: "City is required" });
  }
  try {
    const response = await axios.get(
      `https://api.ambeedata.com/latest/by-city?city=${city}`,
      {
        headers: {
          "x-api-key": AMBEE_API_KEY,
          "Content-type": "application/json",
        },
      }
    );
    res.json(response.data);
  } catch (error) {
    console.error("Error fetching AQI:", error.message);
    res.status(500).json({ error: "Failed to fetch AQI data" });
  }
});

async function latlong(city) {
  try {
    if (!city) {
      throw new Error("City is required");
    }
    const response = await axios.get(
      `https://api.ambeedata.com/geocode/by-place?place=${city}`,
      {
        headers: {
          "x-api-key": AMBEE_API_KEY,
          "Content-type": "application/json",
        },
      }
    );
    const locationData = response.data.data;
    if (!locationData || locationData.length === 0) {
      throw new Error("Location not found");
    }

    const lat = locationData[0].lat;
    const lng = locationData[0].lng;

    return { lat, lng };
  } catch (error) {
    console.log("Error fetching weather Data", error.message);
    throw new Error("Failed to fetch weather data");
  }
}

app.get("/api/weather", async (req, res) => {
  // Endpoint to fetch weather data

  try {
    const city = req.query.city;

    if (!city) {
      return res.status(400).json({ error: "City is required" });
    }

    const { lat, lng } = await latlong(city);

    const response = await axios.get(
      ` https://api.ambeedata.com/weather/latest/by-lat-lng?lat=${lat}&lng=${lng}`,
      {
        headers: {
          "x-api-key": AMBEE_API_KEY,
          "Content-type": "application/json",
        },
      }
    );
    res.json(response.data);
  } catch (error) {
    console.log("Error fetching weather Data", error.message);
    res.status(500).json({ error: "Failed to fetch weather data" });
  }
});

//GEMINI AI INTEGRATION

const prompt = `
You are an AI Environmental Health Advisor.

You will receive environmental data containing:
- Pollen counts (grass, tree, weed)
- Weather data (temperature, humidity, wind, etc.)
- Air Quality Index (AQI)

Analyze these to produce a detailed health advisory report.
The analysis must include:
1. Evaluation of air quality and its possible health impacts.
2. Assessment of pollen exposure and allergy risk (Low, Moderate, High).
3. Specific allergen impacts — identify which groups (e.g., people with asthma, hay fever, sinusitis, or dust allergy) may be affected and how.
4. Weather influence — explain how weather factors (humidity, temperature, wind) affect pollen spread or air pollution.
5. Overall health risk index (combine pollen + AQI + weather factors).
6. Clear daily health recommendations for both the general public and sensitive individuals.
7. A short summary in plain English (1–2 lines).

Format the output as a structured JSON strictly following the schema below.
`;

const responseSchema = {
  type: "object",
  properties: {
    air_quality: {
      type: "object",
      properties: {
        level: { type: "string" },
        aqi_value: { type: "string" },
        description: { type: "string" },
      },
      required: ["level", "aqi_value", "description"],
    },
    pollen_analysis: {
      type: "object",
      properties: {
        grass_pollen: { type: "string" },
        tree_pollen: { type: "string" },
        weed_pollen: { type: "string" },
        overall_risk: { type: "string" },
        affected_groups: {
          type: "array",
          items: { type: "string" },
        },
      },
      required: [
        "grass_pollen",
        "tree_pollen",
        "weed_pollen",
        "overall_risk",
        "affected_groups",
      ],
    },
    weather_influence: {
      type: "object",
      properties: {
        temperature_effect: { type: "string" },
        humidity_effect: { type: "string" },
        wind_effect: { type: "string" },
      },
      required: ["temperature_effect", "humidity_effect", "wind_effect"],
    },
    health_index: {
      type: "object",
      properties: {
        score: { type: "number" },
        category: { type: "string" },
        explanation: { type: "string" },
      },
      required: ["score", "category", "explanation"],
    },
    recommendations: {
      type: "object",
      properties: {
        general_public: { type: "array", items: { type: "string" } },
        sensitive_individuals: { type: "array", items: { type: "string" } },
      },
      required: ["general_public", "sensitive_individuals"],
    },
    summary: { type: "string" },
  },
  required: [
    "air_quality",
    "pollen_analysis",
    "weather_influence",
    "health_index",
    "recommendations",
    "summary",
  ],
};

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
console.log("GEMINI_API_KEY:", process.env.GEMINI_API_KEY);

const model = genAI.getGenerativeModel({
  model: "gemini-2.0-flash", // or "gemini-2.5-pro" if available
});

app.post("/api/gemini", async (req, res) => {
  try {
    console.log(req.body);
    const data = req.body;

    if (!req.body) {
      return res.status(400).json({ error: "Request body is required" });
    }

    const finalPrompt = `${prompt}\n\nUser Data:\n${JSON.stringify(
      data,
      null,
      2
    )}`;

    const result = await model.generateContent({
      contents: [
        {
          role: "user",
          parts: [{ text: finalPrompt }],
        },
      ],
      generationConfig: {
        maxOutputTokens: 3000,
        temperature: 0.5,
        responseMimeType: "application/json",
        responseSchema,
      },
    });

    const reply = await result.response.text();
    const parsed = JSON.parse(reply);

    console.log("✅ Gemini analysis generated successfully");
    res.status(200).json(parsed);
  } catch (error) {
    console.error("❌ Error generating Gemini analysis:", error);
    res.status(500).json({
      error: "Failed to generate Gemini analysis",
      details: error.message,
    });
  }
});

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
