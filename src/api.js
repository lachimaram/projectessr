import axios from "axios";

export const API = axios.create({
  baseURL: "http://localhost:3000/api",
});

export const setToken = (token) => {
  API.defaults.headers.common["Authorization"] = "Bearer " + token;
};
