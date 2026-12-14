// ---------- Imports ----------
// Packages
import express, {
  type Application,
  type Request,
  type Response,
} from "express";
import cors from "cors";
import sendResponse from "./utils/sendResponse.js";

// Middleware
import notFound from "./middleware/notFound.js";
import globalErrorHandler from "./middleware/error.middleware.js";

// Our route modules
import { authRoute } from "./modules/auth/auth.route.js";
import { eventRoute } from "./modules/event/event.route.js";
import { bookingRoute } from "./modules/booking/booking.route.js";

// ---------- App ----------
const app: Application = express();

// ---------- CORS ----------
app.use(cors());

// ---------- Body parsers ----------
app.use(express.json());

// Health check
app.get("/", (req: Request, res: Response) => {
  sendResponse(res, {
    statusCode: 200,
    message: "EventHive API is running",
    data: null,
  });
});

// ---------- Routes ----------
app.use("/api/v1/auth", authRoute);
app.use("/api/v1/events", eventRoute);
app.use("/api/v1/bookings", bookingRoute);

// ---------- Not found (after all routes) ----------
app.use(notFound);

// ---------- Global error handler (must be last) ----------
app.use(globalErrorHandler);

export default app;
