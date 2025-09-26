"use client";

import { useState, useEffect } from "react";
import axios from "axios";
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend,
} from "chart.js";
import { Bar } from "react-chartjs-2";
import {
  Card,
  CardHeader,
  CardTitle,
  CardContent,
  CardDescription,
  CardFooter,
} from "./components/ui/card";
import { Button } from "./components/ui/button";
import { Input } from "./components/ui/input";

ChartJS.register(
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend
);

const GetPollen = () => {
  const [pollenData, setPollenData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [precautionLoading, setPrecautionLoading] = useState(false);
  const [error, setError] = useState(null);
  const [place, setPlace] = useState("");
  const [answer, setAnswer] = useState("");
  const [searchHistory, setSearchHistory] = useState([]);
  const [aqiData, setAqiData] = useState("");
  const [weatherData, setWeatherData] = useState("");

  async function getdata() {
    setPrecautionLoading(true);
    try {
      const data = await axios.post("http://localhost:5000/api/gemini", {
        grass_Pollen: pollenData.data[0].Count.grass_pollen,
        tree_ollen: pollenData.data[0].Count.tree_pollen,
        weed_Pollen: pollenData.data[0].Count.weed_pollen,
        weatherData: weatherData.data,
        aqiData: aqiData.stations ? aqiData.stations[0].AQI : "N/A",
      });
      setAnswer(data.data);
    } catch (error) {
      console.log(error);
    } finally {
      setPrecautionLoading(false);
    }
  }

  const fetchPollenData = async () => {
    setLoading(true);
    try {
      const response = await axios.get(
        `http://localhost:5000/api/pollen?city=${place}`
      );
      setPollenData(response.data);
      setError(null);
      if (place && !searchHistory.includes(place)) {
        setSearchHistory((prev) => [place, ...prev].slice(0, 5));
      }
    } catch (error) {
      setLoading(false);
      setError(
        "Failed to fetch pollen data. Please check your API key and try again."
      );
      console.error("Error fetching pollen data:", error);
    } finally {
      setLoading(false);
    }
  };

  const fetchWeather = async () => {
    setLoading(true);
    try {
      const response = await axios.get(
        `http://localhost:5000/api/weather?city=${place}`
      );
      setWeatherData(response.data);

      setError(null);
    } catch (error) {
      setError("Error fetching weather data", error);
      setWeatherData(null);
    } finally {
      setLoading(false);
    }
  };

  const fetchAqiData = async () => {
    setLoading(true);
    try {
      const response = await axios.get(
        `http://localhost:5000/api/aqi?city=${place}`
      );
      setAqiData(response.data);
      setError(null);
    } catch (error) {
      setError("Error fetching AQI data", error);
      setAqiData(null);
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = (e) => {
    e.preventDefault();
    if (place.trim()) {
      fetchPollenData();
      fetchAqiData();
      fetchWeather();
    }
  };

  const handleHistoryClick = (location) => {
    setPlace(location);
    fetchPollenData();
    fetchAqiData();
    fetchWeather();
  };

  useEffect(() => {
    setAnswer("");
  }, [place]);

  useEffect(() => {
    if (place.trim() !== "") {
      fetchPollenData();
    }
  }, []);

  const getPollenChartData = () => {
    if (pollenData && pollenData.data && pollenData.data.length > 0) {
      const grassPollen = pollenData.data[0].Count.grass_pollen;
      const treePollen = pollenData.data[0].Count.tree_pollen;
      const weedPollen = pollenData.data[0].Count.weed_pollen;

      return {
        labels: ["Grass Pollen", "Tree Pollen", "Weed Pollen"],
        datasets: [
          {
            label: "Pollen Count",
            data: [grassPollen, treePollen, weedPollen],
            backgroundColor: [
              "hsl(var(--primary))",
              "hsl(var(--primary))",
              "hsl(var(--destructive))",
            ],
            borderColor: [
              "hsl(var(--primary))",
              "hsl(var(--secondary))",
              "hsl(var(--destructive))",
            ],
            borderWidth: 1,
          },
        ],
      };
    }

    return {
      labels: [],
      datasets: [],
    };
  };

  const options = {
    responsive: true,
    plugins: {
      legend: {
        display: true,
        position: "top",
        labels: {
          color: "hsl(var(--foreground))",
        },
      },
      title: {
        display: true,
        text: `Pollen Count in ${place || "your area"}`,
        color: "hsl(var(--foreground))",
      },
    },
    scales: {
      y: {
        beginAtZero: true,
        grid: {
          color: "hsl(var(--border))",
        },
        ticks: {
          color: "hsl(var(--foreground))",
        },
      },
      x: {
        grid: {
          color: "hsl(var(--border))",
        },
        ticks: {
          color: "hsl(var(--foreground))",
        },
      },
    },
  };
  const getAQIColor = (aqi) => {
    if (aqi <= 50) {
      return "text-green-500"; // Good
    } else if (aqi <= 100) {
      return "text-yellow-500"; // Moderate
    } else if (aqi <= 150) {
      return "text-orange-500"; // Unhealthy for Sensitive Groups
    } else if (aqi <= 200) {
      return "text-red-500"; // Unhealthy
    } else if (aqi <= 300) {
      return "text-purple-500"; // Very Unhealthy
    } else {
      return "text-pink-500"; // Hazardous
    }
  };

  const getUVColor = (uv) => {
    if (uv <= 2) {
      return "text-green-500"; // Low
    } else if (uv <= 5) {
      return "text-yellow-500"; // Moderate
    } else if (uv <= 7) {
      return "text-orange-500"; // High
    } else if (uv <= 10) {
      return "text-red-500"; // Very High
    } else {
      return "text-purple-500"; // Extreme
    }
  };
  const getTemperatureColor = (tempinF) => {
    const temp = ((tempinF - 32) * 5) / 9;
    if (temp <= 0) {
      return "text-blue-500"; // Freezing
    } else if (temp <= 10) {
      return "text-cyan-500"; // Cold
    } else if (temp <= 25) {
      return "text-green-500"; // Pleasant
    } else if (temp <= 35) {
      return "text-yellow-500"; // Warm
    } else if (temp <= 45) {
      return "text-orange-500"; // Hot
    } else {
      return "text-red-600"; // Very Hot
    }
  };

  const getAQIDescription = (aqi) => {
    if (aqi <= 50) {
      return "Air quality is considered satisfactory, and air pollution poses little or no risk.";
    } else if (aqi <= 100) {
      return "Air quality is acceptable; some pollutants may be a moderate health concern for sensitive people.";
    } else if (aqi <= 150) {
      return "Members of sensitive groups may experience health effects. The general public is not likely affected.";
    } else if (aqi <= 200) {
      return "Everyone may begin to experience health effects; sensitive groups may experience more serious effects.";
    } else if (aqi <= 300) {
      return "Health alert: everyone may experience more serious health effects.";
    } else {
      return "Health warning of emergency conditions: the entire population is more likely to be affected.";
    }
  };

  const getRiskLevelColor = (risk) => {
    switch (risk.toLowerCase()) {
      case "high":
        return "text-destructive";
      case "moderate":
        return "text-yellow-500";
      case "low":
        return "text-green-500";
      default:
        return "text-red-500";
    }
  };

  const getRiskLevelDescription = (risk) => {
    switch (risk.toLowerCase()) {
      case "high":
        return "Consider staying indoors and taking precautions";
      case "moderate":
        return "Take basic precautions when going outside";
      case "low":
        return "Generally safe for outdoor activities";
      default:
        return "Take immediate action and seek medical attention";
    }
  };
  const getPollenRiskColor = (pollenCount) => {
    if (pollenCount >= 0 && pollenCount <= 50) {
      return "text-green-500"; // Low
    } else if (pollenCount > 50 && pollenCount <= 150) {
      return "text-yellow-500"; // Moderate
    } else if (pollenCount > 150 && pollenCount <= 300) {
      return "text-orange-500"; // High
    } else if (pollenCount > 300 && pollenCount <= 500) {
      return "text-red-500"; // Very High
    } else {
      return "text-red-500 "; // Extremely High / Error
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-background to-muted/20">
      <div className="container mx-auto px-4 py-8 max-w-6xl">
        {/* Hero Section */}
        <div className="text-center mb-12">
          <h1 className="text-xl md:text-5xl font-bold bg-gradient-to-r from-primary to-primary/70 bg-clip-text text-transparent mb-4">
            Air Quality & Pollen Monitor
          </h1>
          <p className="text-xl text-muted-foreground max-w-2xl mx-auto leading-relaxed">
            Get real-time environmental health insights powered by AI analysis
          </p>
        </div>

        <Card className="mb-8 shadow-lg border-0 bg-card/50 backdrop-blur-sm">
          <CardHeader className="text-center pb-6">
            <CardTitle className="text-xl font-semibold">
              {place
                ? `Environmental Data for ${place}`
                : "Enter Your Location"}
            </CardTitle>
            <CardDescription className="text-base">
              Discover detailed air quality, pollen levels, and personalized
              health recommendations
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <form onSubmit={handleSearch} className="space-y-6">
              <div className="flex flex-col sm:flex-row justify-center items-center gap-4 max-w-md mx-auto">
                <Input
                  type="text"
                  required
                  className="w-full h-12 text-lg border-2 focus:border-primary/50 transition-colors"
                  placeholder="Enter city name..."
                  value={place}
                  onChange={(e) => setPlace(e.target.value)}
                />
                <Button
                  type="submit"
                  disabled={loading}
                  className="h-12 px-8 text-lg font-medium"
                >
                  {loading ? "Analyzing..." : "Analyze"}
                </Button>
              </div>

              {searchHistory.length > 0 && (
                <div className="flex flex-wrap gap-2 justify-center items-center pt-4 border-t">
                  <span className="text-sm text-muted-foreground font-medium">
                    Recent searches:
                  </span>
                  {searchHistory.map((location, index) => (
                    <Button
                      key={index}
                      variant="outline"
                      size="sm"
                      onClick={() => handleHistoryClick(location)}
                      className="text-xs hover:bg-primary/10 transition-colors"
                    >
                      {location}
                    </Button>
                  ))}
                </div>
              )}
            </form>

            {error && (
              <div className="text-center p-6 bg-destructive/10 border border-destructive/20 rounded-lg">
                <p className="text-destructive font-medium">{error}</p>
              </div>
            )}

            {loading && (
              <div className="text-center p-8">
                <div className="inline-block animate-spin rounded-full h-12 w-12 border-4 border-primary border-t-transparent mb-4"></div>
                <p className="text-lg font-medium">
                  Gathering environmental data...
                </p>
                <p className="text-sm text-muted-foreground">
                  This may take a few moments
                </p>
              </div>
            )}
          </CardContent>
        </Card>

        {!loading && weatherData && (
          <Card className="mb-8 shadow-lg border-0 bg-gradient-to-r from-blue-50/50 to-cyan-50/50 dark:from-blue-950/20 dark:to-cyan-950/20">
            <CardHeader>
              <CardTitle className="text-2xl font-semibold text-center flex items-center justify-center gap-2">
                <span className="text-2xl">🌤️</span>
                Weather Conditions
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
                <div className="text-center p-4 bg-white/60 dark:bg-gray-800/60 rounded-xl backdrop-blur-sm">
                  <div className="text-3xl mb-2">🌡️</div>
                  <span className="block text-sm font-medium text-muted-foreground mb-1">
                    Temperature
                  </span>
                  <span
                    className={`text-xl font-bold ${getTemperatureColor(
                      weatherData.data.temperature
                    )}`}
                  >
                    {(((weatherData.data.temperature - 32) * 5) / 9).toFixed(1)}
                    °C
                  </span>
                </div>
                <div className="text-center p-4 bg-white/60 dark:bg-gray-800/60 rounded-xl backdrop-blur-sm">
                  <div className="text-3xl mb-2">💧</div>
                  <span className="block text-sm font-medium text-muted-foreground mb-1">
                    Humidity
                  </span>
                  <span className="text-xl font-bold">
                    {weatherData.data.humidity}%
                  </span>
                </div>
                <div className="text-center p-4 bg-white/60 dark:bg-gray-800/60 rounded-xl backdrop-blur-sm">
                  <div className="text-3xl mb-2">☀️</div>
                  <span className="block text-sm font-medium text-muted-foreground mb-1">
                    UV Index
                  </span>
                  <span
                    className={`text-xl font-bold ${getUVColor(
                      weatherData.data.uvIndex
                    )}`}
                  >
                    {weatherData.data.uvIndex}
                  </span>
                </div>
                <div className="text-center p-4 bg-white/60 dark:bg-gray-800/60 rounded-xl backdrop-blur-sm">
                  <div className="text-3xl mb-2">🌤️</div>
                  <span className="block text-sm font-medium text-muted-foreground mb-1">
                    Conditions
                  </span>
                  <span className="text-lg font-medium">
                    {weatherData.data.icon}
                  </span>
                </div>
              </div>
              <div className="p-4 bg-white/40 dark:bg-gray-800/40 rounded-xl backdrop-blur-sm">
                <p className="font-semibold text-center mb-2">
                  Weather Summary
                </p>
                <p className="text-center text-muted-foreground">
                  {weatherData.data.summary}
                </p>
              </div>
            </CardContent>
          </Card>
        )}

        {!loading &&
          aqiData &&
          aqiData.stations &&
          aqiData.stations.length > 0 && (
            <Card className="mb-8 shadow-lg border-0 bg-gradient-to-r from-green-50/50 to-yellow-50/50 dark:from-green-950/20 dark:to-yellow-950/20">
              <CardHeader>
                <CardTitle className="text-2xl font-semibold text-center flex items-center justify-center gap-2">
                  <span className="text-2xl">🏭</span>
                  Air Quality Index
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-center p-6 bg-white/60 dark:bg-gray-800/60 rounded-xl backdrop-blur-sm">
                  <div
                    className={`text-5xl font-bold mb-2 ${getAQIColor(
                      aqiData.stations[0].AQI
                    )}`}
                  >
                    {aqiData.stations[0].AQI}
                  </div>
                  <p className="text-lg font-medium mb-3">Air Quality Index</p>
                  <p className="text-muted-foreground mb-4">
                    {getAQIDescription(aqiData.stations[0].AQI)}
                  </p>
                  <p className="text-sm text-muted-foreground">
                    Measured at: {aqiData.stations[0].placeName}
                  </p>
                </div>
              </CardContent>
            </Card>
          )}

        {!loading &&
          pollenData &&
          pollenData.data &&
          pollenData.data.length > 0 && (
            <div className="space-y-8">
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Risk Assessment Card */}
                <Card className="shadow-lg border-0 bg-gradient-to-br from-orange-50/50 to-red-50/50 dark:from-orange-950/20 dark:to-red-950/20">
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <span className="text-xl">⚠️</span>
                      Risk Assessment
                    </CardTitle>
                    <CardDescription>
                      Current pollen risk levels by type
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-3">
                      {Object.entries(pollenData.data[0].Risk).map(
                        ([type, risk]) => (
                          <div
                            key={type}
                            className="flex justify-between items-center p-4 bg-white/60 dark:bg-gray-800/60 rounded-lg backdrop-blur-sm hover:bg-white/80 dark:hover:bg-gray-800/80 transition-colors"
                          >
                            <div>
                              <span className="font-medium capitalize text-lg">
                                {type.replace("_", " ")}
                              </span>
                              <p className="text-sm text-muted-foreground">
                                {getRiskLevelDescription(risk)}
                              </p>
                            </div>
                            <span
                              className={`${getRiskLevelColor(
                                risk
                              )} font-bold text-lg px-3 py-1 rounded-full bg-white/50 dark:bg-gray-700/50`}
                            >
                              {risk}
                            </span>
                          </div>
                        )
                      )}
                    </div>
                  </CardContent>
                </Card>

                {/* Pollen Counts Card */}
                <Card className="shadow-lg border-0 bg-gradient-to-br from-purple-50/50 to-pink-50/50 dark:from-purple-950/20 dark:to-pink-950/20">
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <span className="text-xl">🌸</span>
                      Pollen Counts
                    </CardTitle>
                    <CardDescription>
                      Detailed pollen measurements (grains/m³)
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-3">
                      {Object.entries(pollenData.data[0].Count).map(
                        ([type, count]) => (
                          <div
                            key={type}
                            className="flex justify-between items-center p-4 bg-white/60 dark:bg-gray-800/60 rounded-lg backdrop-blur-sm hover:bg-white/80 dark:hover:bg-gray-800/80 transition-colors"
                          >
                            <span className="font-medium capitalize text-lg">
                              {type.replace("_", " ")}
                            </span>
                            <span
                              className={`${getPollenRiskColor(
                                count
                              )} font-bold text-xl px-3 py-1 rounded-full bg-white/50 dark:bg-gray-700/50`}
                            >
                              {count}
                            </span>
                          </div>
                        )
                      )}
                    </div>
                  </CardContent>
                </Card>
              </div>

              {/* Chart Card */}
              <Card className="shadow-lg border-0 bg-gradient-to-r from-indigo-50/50 to-purple-50/50 dark:from-indigo-950/20 dark:to-purple-950/20">
                <CardHeader>
                  <CardTitle className="text-center flex items-center justify-center gap-2">
                    <span className="text-xl">📊</span>
                    Pollen Distribution Analysis
                  </CardTitle>
                  <CardDescription className="text-center">
                    Visual representation of current pollen levels
                  </CardDescription>
                </CardHeader>
                <CardContent className="p-6">
                  <div className="bg-white/60 dark:bg-gray-800/60 p-4 rounded-xl backdrop-blur-sm">
                    <Bar data={getPollenChartData()} options={options} />
                  </div>
                </CardContent>
              </Card>

              <div className="text-center">
                <Button
                  onClick={getdata}
                  className="px-8 py-4 text-lg font-semibold bg-gradient-to-r from-primary to-primary/80 hover:from-primary/90 hover:to-primary/70 shadow-lg hover:shadow-xl transition-all duration-300 transform hover:scale-105"
                  disabled={precautionLoading}
                >
                  {precautionLoading ? (
                    <div className="flex items-center gap-2">
                      <div className="animate-spin rounded-full h-5 w-5 border-2 border-white border-t-transparent"></div>
                      Generating AI Recommendations...
                    </div>
                  ) : (
                    <div className="flex items-center gap-2">
                      <span className="text-xl">🤖</span>
                      Get AI Health Recommendations
                    </div>
                  )}
                </Button>
              </div>

              {!precautionLoading && answer && (
                <div className="space-y-6">
                  {/* Summary Card */}
                  <Card className="shadow-xl border-0 bg-gradient-to-r from-emerald-50/50 to-teal-50/50 dark:from-emerald-950/20 dark:to-teal-950/20">
                    <CardHeader>
                      <CardTitle className="text-center text-2xl flex items-center justify-center gap-2">
                        <span className="text-2xl">🎯</span>
                        AI Health Summary
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="p-6 bg-white/60 dark:bg-gray-800/60 rounded-xl backdrop-blur-sm">
                        <p className="text-lg text-center leading-relaxed font-medium">
                          {answer.summary}
                        </p>
                      </div>
                    </CardContent>
                  </Card>

                  {/* Air Quality Analysis */}
                  <Card className="shadow-lg border-0">
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2">
                        <span className="text-xl">🌬️</span>
                        Air Quality Analysis
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-4">
                        <div className="flex justify-between items-center p-4 bg-muted/50 rounded-lg">
                          <span className="font-medium text-lg">AQI Level</span>
                          <span
                            className={`font-bold text-xl ${getAQIColor(
                              answer.air_quality?.aqi_value || 0
                            )}`}
                          >
                            {answer.air_quality?.level} (
                            {answer.air_quality?.aqi_value})
                          </span>
                        </div>
                        <div className="p-4 bg-muted/30 rounded-lg">
                          <p className="text-muted-foreground leading-relaxed">
                            {answer.air_quality?.description}
                          </p>
                        </div>
                      </div>
                    </CardContent>
                  </Card>

                  {/* Pollen Analysis */}
                  <Card className="shadow-lg border-0">
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2">
                        <span className="text-xl">🌸</span>
                        Detailed Pollen Analysis
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-4">
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                          <div className="p-4 bg-muted/50 rounded-lg text-center">
                            <h4 className="font-medium mb-2">Grass Pollen</h4>
                            <p
                              className={`font-bold ${getRiskLevelColor(
                                answer.pollen_analysis?.grass_pollen || "low"
                              )}`}
                            >
                              {answer.pollen_analysis?.grass_pollen}
                            </p>
                          </div>
                          <div className="p-4 bg-muted/50 rounded-lg text-center">
                            <h4 className="font-medium mb-2">Tree Pollen</h4>
                            <p
                              className={`font-bold ${getRiskLevelColor(
                                answer.pollen_analysis?.tree_pollen || "low"
                              )}`}
                            >
                              {answer.pollen_analysis?.tree_pollen}
                            </p>
                          </div>
                          <div className="p-4 bg-muted/50 rounded-lg text-center">
                            <h4 className="font-medium mb-2">Weed Pollen</h4>
                            <p
                              className={`font-bold ${getRiskLevelColor(
                                answer.pollen_analysis?.weed_pollen || "low"
                              )}`}
                            >
                              {answer.pollen_analysis?.weed_pollen}
                            </p>
                          </div>
                        </div>

                        <div className="p-4 bg-muted/50 rounded-lg">
                          <div className="flex justify-between items-center mb-3">
                            <span className="font-medium">Overall Risk</span>
                            <span
                              className={`font-bold ${getRiskLevelColor(
                                answer.pollen_analysis?.overall_risk || "low"
                              )}`}
                            >
                              {answer.pollen_analysis?.overall_risk}
                            </span>
                          </div>

                          {answer.pollen_analysis?.affected_groups &&
                            answer.pollen_analysis.affected_groups.length >
                              0 && (
                              <div>
                                <h4 className="font-medium mb-2">
                                  Affected Groups:
                                </h4>
                                <div className="flex flex-wrap gap-2">
                                  {answer.pollen_analysis.affected_groups.map(
                                    (group, index) => (
                                      <span
                                        key={index}
                                        className="px-3 py-1 bg-destructive/10 text-destructive rounded-full text-sm"
                                      >
                                        {group}
                                      </span>
                                    )
                                  )}
                                </div>
                              </div>
                            )}
                        </div>
                      </div>
                    </CardContent>
                  </Card>

                  {/* Weather Influence */}
                  <Card className="shadow-lg border-0">
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2">
                        <span className="text-xl">🌦️</span>
                        Weather Impact on Health
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-4">
                        <div className="p-3 bg-muted/50 rounded-lg">
                          <h4 className="font-medium mb-2">
                            Temperature Effect
                          </h4>
                          <p className="text-muted-foreground leading-relaxed">
                            {answer.weather_influence?.temperature_effect}
                          </p>
                        </div>
                        <div className="p-3 bg-muted/50 rounded-lg">
                          <h4 className="font-medium mb-2">Humidity Effect</h4>
                          <p className="text-muted-foreground leading-relaxed">
                            {answer.weather_influence?.humidity_effect}
                          </p>
                        </div>
                        <div className="p-3 bg-muted/50 rounded-lg">
                          <h4 className="font-medium mb-2">Wind Effect</h4>
                          <p className="text-muted-foreground leading-relaxed">
                            {answer.weather_influence?.wind_effect}
                          </p>
                        </div>
                      </div>
                    </CardContent>
                  </Card>

                  {/* Health Index */}
                  <Card className="shadow-lg border-0">
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2">
                        <span className="text-xl">❤️</span>
                        Overall Health Index
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="text-center space-y-4">
                        <div className="p-6 bg-muted/50 rounded-lg">
                          <div className="text-4xl font-bold mb-2">
                            {answer.health_index?.score}/10
                          </div>
                          <div
                            className={`text-xl font-semibold mb-3 ${getRiskLevelColor(
                              answer.health_index?.category || "low"
                            )}`}
                          >
                            {answer.health_index?.category}
                          </div>
                          <p className="text-muted-foreground leading-relaxed">
                            {answer.health_index?.explanation}
                          </p>
                        </div>
                      </div>
                    </CardContent>
                  </Card>

                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    <Card className="shadow-lg border-0 bg-gradient-to-br from-green-50/50 to-emerald-50/50 dark:from-green-950/20 dark:to-emerald-950/20">
                      <CardHeader>
                        <CardTitle className="text-green-700 dark:text-green-400 flex items-center gap-2">
                          <span className="text-xl">👥</span>
                          General Public
                        </CardTitle>
                        <CardDescription>
                          Recommendations for healthy individuals
                        </CardDescription>
                      </CardHeader>
                      <CardContent>
                        <ul className="space-y-3">
                          {answer.recommendations?.general_public?.map(
                            (recommendation, index) => (
                              <li
                                key={index}
                                className="flex items-start gap-3 p-3 bg-white/60 dark:bg-gray-800/60 rounded-lg backdrop-blur-sm"
                              >
                                <span className="text-green-500 text-lg mt-0.5">
                                  ✓
                                </span>
                                <span className="text-sm leading-relaxed">
                                  {recommendation}
                                </span>
                              </li>
                            )
                          )}
                        </ul>
                      </CardContent>
                    </Card>

                    <Card className="shadow-lg border-0 bg-gradient-to-br from-orange-50/50 to-red-50/50 dark:from-orange-950/20 dark:to-red-950/20">
                      <CardHeader>
                        <CardTitle className="text-orange-700 dark:text-orange-400 flex items-center gap-2">
                          <span className="text-xl">⚕️</span>
                          Sensitive Individuals
                        </CardTitle>
                        <CardDescription>
                          Special precautions for at-risk groups
                        </CardDescription>
                      </CardHeader>
                      <CardContent>
                        <ul className="space-y-3">
                          {answer.recommendations?.sensitive_individuals?.map(
                            (recommendation, index) => (
                              <li
                                key={index}
                                className="flex items-start gap-3 p-3 bg-white/60 dark:bg-gray-800/60 rounded-lg backdrop-blur-sm"
                              >
                                <span className="text-orange-500 text-lg mt-0.5">
                                  ⚠
                                </span>
                                <span className="text-sm leading-relaxed">
                                  {recommendation}
                                </span>
                              </li>
                            )
                          )}
                        </ul>
                      </CardContent>
                    </Card>
                  </div>
                </div>
              )}
            </div>
          )}

        <Card className="mt-8 border-t bg-muted/30">
          <CardFooter className="flex justify-center py-6">
            <p className="text-sm text-muted-foreground text-center">
              Data provided by Ambee API | Last updated:{" "}
              {new Date().toLocaleDateString()}
            </p>
          </CardFooter>
        </Card>
      </div>
    </div>
  );
};

export default GetPollen;
