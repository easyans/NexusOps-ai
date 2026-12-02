import { build } from "esbuild";

// Bundle our own code (including the TypeScript-source @nexusops/* workspaces);
// leave third-party packages external so they load from node_modules at runtime.
await build({
  entryPoints: ["src/server.ts"],
  outfile: "dist/server.js",
  bundle: true,
  platform: "node",
  format: "esm",
  target: "node22",
  sourcemap: true,
  plugins: [
    {
      name: "externalize-third-party",
      setup(b) {
        b.onResolve({ filter: /^[^./]/ }, (args) =>
          args.path.startsWith("@nexusops/") ? undefined : { path: args.path, external: true },
        );
      },
    },
  ],
});
