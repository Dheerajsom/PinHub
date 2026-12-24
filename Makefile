DOCKER_USERNAME ?= Dheerajsom
APPLICATION_NAME ?= pinhub

build:
	docker build --no-cache -t ${DOCKER_USERNAME}/${APPLICATION_NAME}:latest .

push:
	docker push ${DOCKER_USERNAME}/${APPLICATION_NAME}

build-push:
	docker buildx build --platform linux/amd64,linux/arm64 --no-cache --push --tag ${DOCKER_USERNAME}/${APPLICATION_NAME}:latest .

start:
	docker run -p 3000:3000 ${DOCKER_USERNAME}/${APPLICATION_NAME}
