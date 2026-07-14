import axios from "axios";

const BASE_URL = process.env.REACT_APP_API_URL || "http://127.0.0.1:5000";

const client = axios.create({ baseURL: BASE_URL });

export const fetchPrices = (start, end) =>
  client
    .get("/api/prices", { params: { start, end } })
    .then((res) => res.data);

export const fetchSummary = (start, end) =>
  client
    .get("/api/prices/summary", { params: { start, end } })
    .then((res) => res.data);

export const fetchEvents = () =>
  client.get("/api/events").then((res) => res.data);

export const fetchChangePoints = () =>
  client.get("/api/changepoints").then((res) => res.data);
