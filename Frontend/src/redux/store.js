import { configureStore } from "@reduxjs/toolkit";
import userReducer from "./userSlice";
import { injectStore } from "../services/api.js";

const store = configureStore({
  reducer: {
    user: userReducer,
  },
});

// Inject store instance context to allow dynamic interceptor dispatch access
injectStore(store);

export default store;
