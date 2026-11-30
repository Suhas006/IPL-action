const mongoose = require("mongoose");

const UserSchema = new mongoose.Schema(
  {
    username: { type: String, required: true, trim: true },
    email: { type: String, unique: true, sparse: true, trim: true, lowercase: true },
    googleId: { type: String, default: "" },
    favoriteTeam: { type: String, default: "CSK" }
  },
  { timestamps: true }
);

module.exports = mongoose.model("User", UserSchema);
