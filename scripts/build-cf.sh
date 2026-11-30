#!/usr/bin/env sh
set -eu

export PATH="$HOME/.cargo/bin:$PATH"
mkdir -p "$HOME/.cargo/bin"

if ! command -v rustup >/dev/null 2>&1; then
	curl https://sh.rustup.rs -sSf | sh -s -- -y --profile minimal --default-toolchain stable
fi

rustup toolchain install stable --profile minimal --no-self-update
export RUSTUP_TOOLCHAIN=stable
rustup target add wasm32-unknown-unknown --toolchain stable

if ! command -v wasm-pack >/dev/null 2>&1; then
	WASM_PACK_VERSION="0.15.0"
	WASM_PACK_DIR="wasm-pack-v${WASM_PACK_VERSION}-x86_64-unknown-linux-musl"
	curl -sSfL "https://github.com/wasm-bindgen/wasm-pack/releases/download/v${WASM_PACK_VERSION}/${WASM_PACK_DIR}.tar.gz" |
		tar -xz --strip-components=1 -C "$HOME/.cargo/bin" "${WASM_PACK_DIR}/wasm-pack"
fi

pnpm build
