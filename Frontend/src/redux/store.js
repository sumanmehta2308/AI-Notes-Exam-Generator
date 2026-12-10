import { configureStore } from "@reduxjs/toolkit";
import userReducer from "./userSlice";
import { injectStore } from "../services/api.js";

const store = configureStore({
  reducer: {
    user: userReducer,
  },
});


injectStore(store);

export default store;
