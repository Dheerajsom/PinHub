# Docker Guide

## Run via Docker

Run `docker run -p 3000:3000 dheerajsom/pinHub` or simply `make start` to pull and start the container

## Run with Docker-Compose

- Copy the `docker-compose.yml` file and open a termianl in the same folder.
- Run `docker compose up`

## Building the Image

- Clone the repository: `git clone https://github.com/Dheerajsom/PinHub`
- Open a terminal inside the repository folder
- Run `make build` and optionally `make push` to publish the image to registry
- Or run `make build-push` to build the image for both `linux/amd64` and `linux/arm64` platforms and then push
