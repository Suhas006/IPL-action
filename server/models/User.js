const mongoose = require("mongoose");

const UserSchema = new mongoose.Schema(
  {
    username: { type: String, required: true, unique: true, trim: true },
    favoriteTeam: { type: String, default: "CSK" }
  },
  { timestamps: true }
);

module.exports = mongoose.model("User", UserSchema);
