const mongoose = require("mongoose");
const orderSchema = new mongoose.Schema({
  customerName: { type: String, required: true, trim: true },
  phone: { type: String, required: true, trim: true },
  address: { type: String, required: true, trim: true },
  notes: { type: String, default: "" },
  items: [{ product: { type: mongoose.Schema.Types.ObjectId, ref: "Product" }, productName: String, quantity: Number, price: Number }],
  status: { type: String, enum: ["New", "Confirmed", "In Production", "Ready", "Out for Delivery", "Delivered", "Cancelled"], default: "New" }
}, { timestamps: true });
module.exports = mongoose.model("Order", orderSchema);
