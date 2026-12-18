const path = require("node:path");
const webpack = require("webpack");
const configFor = require("../../webpack.config.js");
const root = path.resolve(__dirname, "../..");
const output = process.argv[2];
if (!output || !path.isAbsolute(output)) throw new Error("Use an absolute webpack output path.");
process.chdir(root);
const config = configFor({}, { mode: "production" });
config.mode = "production";
config.output.path = output;
config.optimization.minimize = false;
webpack(config, (error, stats) => {
  if (error || stats.hasErrors()) {
    console.error(error || stats.toString({ all: false, errors: true }));
    process.exitCode = 1;
  } else console.log(stats.toString({ all: false, warnings: true, timings: true }));
});
