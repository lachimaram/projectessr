require("dotenv").config();
const os = require("os");
const app = require("./app");
const PORT = process.env.PORT || 3000;

function getLocalIPv4() {
  const interfaces = os.networkInterfaces();
  for (const name of Object.keys(interfaces)) {
    const networkInterface = interfaces[name];
    if (!networkInterface) {
      continue;
    }

    for (const iface of networkInterface) {
      if (iface.family === "IPv4" && !iface.internal) {
        return iface.address;
      }
    }
  }

  return "localhost";
}

const localIp = getLocalIPv4();
app.listen(PORT, "0.0.0.0", () => {
  console.log(`🚀 AllerGuide API → http://${localIp}:${PORT}`);
});
