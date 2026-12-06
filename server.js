require("dotenv").config();
const express = require("express");
const mongoose = require("mongoose");
const session = require("express-session");
const MongoStore = require("connect-mongo");
const path = require("path");
const bcrypt = require("bcryptjs");
const Product = require("./src/models/Product");
const Order = require("./src/models/Order");
const User = require("./src/models/User");
const { requireAdmin } = require("./src/middleware/auth");

const app = express();
const PORT = process.env.PORT || 3000;

mongoose.connect(process.env.MONGODB_URI)
  .then(async () => {
    console.log("Connected to MongoDB");
    await seedAdmin();
    await seedProducts();
  })
  .catch(err => console.error("MongoDB connection error:", err.message));

app.set("view engine", "ejs");
app.set("views", path.join(__dirname, "src/views"));
app.use(express.urlencoded({ extended: true }));
app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));
app.use(session({
  secret: process.env.SESSION_SECRET || "development-secret-change-me",
  resave: false,
  saveUninitialized: false,
  store: process.env.MONGODB_URI ? MongoStore.create({ mongoUrl: process.env.MONGODB_URI }) : undefined,
  cookie: { maxAge: 1000 * 60 * 60 * 8, httpOnly: true, sameSite: "lax" }
}));
app.use((req, res, next) => {
  res.locals.admin = req.session.admin || null;
  res.locals.businessPhone = process.env.BUSINESS_PHONE || "";
  res.locals.businessAddress = process.env.BUSINESS_ADDRESS || "Ramnagar, Uttarakhand";
  next();
});

app.get("/", async (req, res) => {
  const products = await Product.find({ active: true }).sort({ createdAt: -1 }).limit(8);
  res.render("home", { products });
});

app.get("/products", async (req, res) => {
  const q = (req.query.q || "").trim();
  const category = req.query.category || "";
  const filter = { active: true };
  if (q) filter.name = { $regex: q, $options: "i" };
  if (category) filter.category = category;
  const products = await Product.find(filter).sort({ createdAt: -1 });
  const categories = await Product.distinct("category", { active: true });
  res.render("products", { products, categories, q, category });
});

app.get("/products/:id", async (req, res) => {
  const product = await Product.findById(req.params.id);
  if (!product || !product.active) return res.status(404).render("404");
  res.render("product", { product });
});

app.post("/orders", async (req, res) => {
  try {
    const { name, phone, address, productId, quantity, notes } = req.body;
    const product = await Product.findById(productId);
    if (!product || !product.active) return res.status(400).send("This product is currently unavailable.");
    const qty = Math.max(1, Math.min(50, Number(quantity) || 1));
    const order = await Order.create({
      customerName: name, phone, address, notes, status: "New",
      items: [{ product: product._id, productName: product.name, quantity: qty, price: product.price }]
    });
    const message = encodeURIComponent(`Hello Bushra Furniture, I placed an order enquiry. Order ID: ${order._id}. Product: ${product.name}. Quantity: ${qty}. Name: ${name}.`);
    const phoneNumber = (process.env.BUSINESS_PHONE || "").replace(/\D/g, "");
    res.render("order-success", { order, whatsappUrl: phoneNumber ? `https://wa.me/${phoneNumber}?text=${message}` : null });
  } catch (err) {
    console.error(err);
    res.status(400).send("Please check your details and try again.");
  }
});

app.get("/track", (req, res) => res.render("track", { order: null, searched: false }));
app.post("/track", async (req, res) => {
  const order = await Order.findById(req.body.orderId).catch(() => null);
  res.render("track", { order, searched: true });
});

app.get("/admin/login", (req, res) => res.render("admin-login", { error: null }));
app.post("/admin/login", async (req, res) => {
  const user = await User.findOne({ email: req.body.email.toLowerCase() });
  if (!user || !(await bcrypt.compare(req.body.password, user.passwordHash))) {
    return res.status(401).render("admin-login", { error: "Incorrect email or password." });
  }
  req.session.admin = { id: user._id, email: user.email };
  res.redirect("/admin");
});
app.post("/admin/logout", (req, res) => req.session.destroy(() => res.redirect("/")));

app.get("/admin", requireAdmin, async (req, res) => {
  const [orders, products, counts] = await Promise.all([
    Order.find().sort({ createdAt: -1 }).limit(30),
    Product.find().sort({ createdAt: -1 }),
    Order.aggregate([{ $group: { _id: "$status", count: { $sum: 1 } } }])
  ]);
  res.render("admin", { orders, products, counts });
});
app.post("/admin/products", requireAdmin, async (req, res) => {
  const { name, category, price, description, image } = req.body;
  await Product.create({ name, category, price: Number(price), description, image });
  res.redirect("/admin");
});
app.post("/admin/products/:id/delete", requireAdmin, async (req, res) => {
  await Product.findByIdAndUpdate(req.params.id, { active: false });
  res.redirect("/admin");
});
app.post("/admin/orders/:id/status", requireAdmin, async (req, res) => {
  const allowed = ["New", "Confirmed", "In Production", "Ready", "Out for Delivery", "Delivered", "Cancelled"];
  if (allowed.includes(req.body.status)) await Order.findByIdAndUpdate(req.params.id, { status: req.body.status });
  res.redirect("/admin");
});

app.use((req, res) => res.status(404).render("404"));

async function seedAdmin() {
  if (!process.env.ADMIN_EMAIL || !process.env.ADMIN_PASSWORD) return;
  const email = process.env.ADMIN_EMAIL.toLowerCase();
  if (!(await User.findOne({ email }))) {
    const passwordHash = await bcrypt.hash(process.env.ADMIN_PASSWORD, 12);
    await User.create({ email, passwordHash });
    console.log(`Created admin account: ${email}`);
  }
}
async function seedProducts() {
  if (await Product.countDocuments()) return;
  await Product.insertMany([
    { name: "Solid Wood Bed", category: "Beds", price: 18500, description: "A sturdy handcrafted bed with a timeless wooden finish.", image: "https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?auto=format&fit=crop&w=900&q=80" },
    { name: "Classic Dining Table", category: "Dining", price: 24000, description: "A warm, durable centrepiece for family meals.", image: "https://images.unsplash.com/photo-1617806118233-18e1de247200?auto=format&fit=crop&w=900&q=80" },
    { name: "Custom Wardrobe", category: "Storage", price: 32000, description: "Made-to-order storage with practical, spacious compartments.", image: "https://images.unsplash.com/photo-1555041469-a586c61ea9bc?auto=format&fit=crop&w=900&q=80" },
    { name: "Wooden Sofa Set", category: "Sofas", price: 28500, description: "Comfortable seating with a classic solid-wood frame.", image: "https://images.unsplash.com/photo-1555041469-a586c61ea9bc?auto=format&fit=crop&w=900&q=80" }
  ]);
}

app.listen(PORT, () => console.log(`Bushra Furniture running at http://localhost:${PORT}`));
