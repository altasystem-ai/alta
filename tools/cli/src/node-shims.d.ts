// The repository has no @types/node (no new dependency): Node's modules are typed loosely for the CLI.
declare module "node:*";
declare const process: any;
