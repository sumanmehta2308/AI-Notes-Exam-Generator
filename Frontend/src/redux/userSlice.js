import { createSlice } from "@reduxjs/toolkit";

const STORAGE_KEY = "examnotes_user_cache";

const loadCachedUser = () => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
};

const userSlice = createSlice({
  name: "user",
  initialState: {
    userData: loadCachedUser(),
  },
  reducers: {
    setUserData: (state, action) => {
      state.userData = action.payload;
      try {
        if (action.payload) {
          localStorage.setItem(STORAGE_KEY, JSON.stringify(action.payload));
        } else {
          localStorage.removeItem(STORAGE_KEY);
        }
      } catch {
        // Ignore storage quota errors
      }
    },
    updateCredits: (state, action) => {
      if (state.userData) {
        state.userData.credits = action.payload;
        try {
          localStorage.setItem(STORAGE_KEY, JSON.stringify(state.userData));
        } catch {
          // Ignore storage quota errors
        }
      }
    },
  },
});

export const { setUserData, updateCredits } = userSlice.actions;
export default userSlice.reducer;
