import { execFileSync } from "node:child_process";

const globalSetup = (): void => {
  execFileSync(
    "docker",
    ["compose", "-p", "guantera-test", "-f", "test.docker-compose.yml", "up", "-d", "--wait"],
    { stdio: "inherit" }
  );
};

export default globalSetup;
