import express, {
  type Application,
  type Request,
  type Response,
} from "express";
import cors from "cors";
import sendResponse from "./utils/sendResponse.js";

import notFound from "./middleware/notFound.js";
import globalErrorHandler from "./middleware/error.middleware.js";

import { authRoute } from "./modules/auth/auth.route.js";
import { eventRoute } from "./modules/event/event.route.js";
import { bookingRoute } from "./modules/booking/booking.route.js";

const app: Application = express();

app.use(cors());

app.use(express.json());

app.get("/", (req: Request, res: Response) => {
  sendResponse(res, {
    statusCode: 200,
    message: "EventHive API is running",
    data: null,
  });
});

app.use("/api/v1/auth", authRoute);
app.use("/api/v1/events", eventRoute);
app.use("/api/v1/bookings", bookingRoute);

app.use(notFound);

app.use(globalErrorHandler);

export default app;
