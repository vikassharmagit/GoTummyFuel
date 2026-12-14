#!/usr/bin/env bash
set -Eeuo pipefail

image_name="${1:?Docker image name is required}"
release_dir="${2:?Release directory is required}"
archive_path="${release_dir}/image.tar.gz"
environment_path="${release_dir}/deploy.env"
container_name="gotummyfuel"
previous_container_name="${container_name}-previous"
app_dir="/opt/gotummyfuel"
data_dir="${app_dir}/data"

cleanup() {
  # shellcheck disable=SC2317
  rm -rf "${release_dir}"
}
trap cleanup EXIT

if [[ ! -f "${archive_path}" || ! -f "${environment_path}" ]]; then
  echo "Deployment archive or environment file is missing."
  exit 1
fi

# Values are written by GitHub Actions with shell-safe quoting.
# shellcheck source=/dev/null
source "${environment_path}"
export JWT_SECRET CORS_ALLOWED_ORIGINS

if [[ -z "${JWT_SECRET:-}" ]]; then
  echo "JWT_SECRET is required."
  exit 1
fi

if ! docker info >/dev/null 2>&1; then
  echo "Docker is unavailable to the current SSH user."
  exit 1
fi

sudo install -d -m 0750 -o "$(id -u)" -g "$(id -g)" "${data_dir}"

if docker image inspect "${image_name}" >/dev/null 2>&1; then
  echo "Docker image ${image_name} is already available on the instance."
else
  echo "Loading Docker image ${image_name}."
  docker load -i "${archive_path}"
fi

docker image inspect "${image_name}" >/dev/null

port_owner="$(docker ps --filter "publish=8080" --format '{{.Names}}')"
if [[ "${port_owner}" == "facade-pos" ]] && ! docker container inspect "${container_name}" >/dev/null 2>&1; then
  echo "Migrating the existing facade-pos container to the managed ${container_name} name."
  docker rename facade-pos "${container_name}"
  port_owner="${container_name}"
fi

if [[ -n "${port_owner}" && "${port_owner}" != "${container_name}" ]]; then
  echo "Port 8080 is currently owned by ${port_owner}. Rename or stop that container before enabling this workflow."
  exit 1
fi

had_previous_container=false
if docker container inspect "${container_name}" >/dev/null 2>&1; then
  current_image="$(docker inspect --format '{{.Config.Image}}' "${container_name}")"
  if [[ "${current_image}" == "${image_name}" ]]; then
    echo "${container_name} is already running ${image_name}; checking its health."
    current_image_is_deployed=true
  else
    current_image_is_deployed=false
    docker rm -f "${previous_container_name}" >/dev/null 2>&1 || true
    docker rename "${container_name}" "${previous_container_name}"
    docker stop "${previous_container_name}" >/dev/null
    had_previous_container=true
  fi
else
  current_image_is_deployed=false
fi

start_application() {
  local -a docker_args=(
    run -d
    --name "${container_name}"
    --restart unless-stopped
    -p 8080:8080
    -e JWT_SECRET
    -e DATABASE_PATH=/app/data/gotummyfueldb
    -v "${data_dir}:/app/data"
  )

  if [[ -n "${CORS_ALLOWED_ORIGINS:-}" ]]; then
    docker_args+=(-e CORS_ALLOWED_ORIGINS)
  fi

  docker "${docker_args[@]}" "${image_name}" >/dev/null
}

application_is_healthy() {
  for _ in {1..30}; do
    if docker inspect --format '{{.State.Running}}' "${container_name}" 2>/dev/null | grep -qx true \
      && curl --fail --silent --show-error --connect-timeout 3 http://127.0.0.1:8080/menu >/dev/null \
      && curl --fail --silent --show-error --connect-timeout 3 http://127.0.0.1:8080/api/public/menu >/dev/null; then
      return 0
    fi
    sleep 2
  done
  return 1
}

if [[ "${current_image_is_deployed}" != true ]]; then
  start_application
fi

if application_is_healthy; then
  docker rm -f "${previous_container_name}" >/dev/null 2>&1 || true
  echo "Sanity checks passed for ${image_name}."
  exit 0
fi

echo "Sanity checks failed for ${image_name}."
docker logs "${container_name}" --tail 200 || true

if [[ "${current_image_is_deployed}" == true ]]; then
  echo "The matching container was left running because no replacement was started."
  exit 1
fi

docker rm -f "${container_name}" >/dev/null 2>&1 || true

if [[ "${had_previous_container}" == true ]]; then
  docker rename "${previous_container_name}" "${container_name}"
  docker start "${container_name}" >/dev/null
  echo "The previous application container has been restored."
fi

exit 1
