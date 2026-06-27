import "dotenv/config";

import { app } from "./app";
import "./jobs/workers/cacheWorker";
import "./jobs/workers/imageWorker";

const PORT = process.env.PORT || 4000;

app.listen(PORT, () =>
  console.log(`Server ready at: http://localhost:${PORT}`)
);