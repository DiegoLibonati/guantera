import { execFileSync } from "node:child_process";

const globalTeardown = (): void => {
  execFileSync(
    "docker",
    ["compose", "-p", "guantera-test", "-f", "test.docker-compose.yml", "down", "-v"],
    { stdio: "inherit" }
  );
};

export default globalTeardown;
