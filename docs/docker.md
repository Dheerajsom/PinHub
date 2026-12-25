# Docker Guide

The image is not published to a registry, so build it from a clone of the
repository first.

## Get the Source

- Clone the repository: `git clone https://github.com/Dheerajsom/PinHub`
- Open a terminal inside the repository folder

## Run with Docker Compose

Run `docker compose up --build`. This builds the image and starts PinHub at
<http://localhost:3000>.

## Run via Docker

- Run `make build` to build `dheerajsom/pinhub:latest`
- Run `make start`, or `docker run -p 3000:3000 dheerajsom/pinhub`, to start it
  at <http://localhost:3000>

## Publishing the Image

These need push access to the Docker Hub repository. Set `DOCKER_USERNAME` to
publish under another account, for example `make build DOCKER_USERNAME=yourname`.

- Run `make build`, then `make push`
- Or run `make build-push` to build the image for both `linux/amd64` and
  `linux/arm64` platforms and then push
