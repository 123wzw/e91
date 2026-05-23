@echo off
echo Building Rust to WebAssembly...

where wasm-pack >nul 2>nul
if %ERRORLEVEL% NEQ 0 (
    echo wasm-pack not found, installing...
    cargo install wasm-pack
)

wasm-pack build --target web --out-dir ../frontend/public/wasm

echo Build completed!
