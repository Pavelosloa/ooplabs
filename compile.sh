#!/bin/bash

# Compile script for all OOP labs
# Run: bash compile.sh

echo "==================================="
echo "Compiling OOP Labs - Bird System"
echo "==================================="

# Check if TypeScript is installed
if ! command -v tsc &> /dev/null
then
    echo "Error: TypeScript compiler (tsc) not found!"
    echo "Install with: npm install -g typescript"
    exit 1
fi

echo ""
echo "Compiling shared modules..."
tsc shared/birds.ts shared/serializer.ts shared/plugin-system.ts shared/processor-system.ts shared/design-patterns.ts --module es6 --target es6

echo ""
echo "Compiling Lab 3 (JSON Serialization)..."
tsc lab3/app.ts --module es6 --target es6

echo ""
echo "Compiling Lab 4 (Plugin System)..."
tsc lab4/app.ts --module es6 --target es6
tsc lab4/plugins/parrot-plugin.ts --module es6 --target es6
tsc lab4/plugins/penguin-plugin.ts --module es6 --target es6

echo ""
echo "Compiling Lab 5 (Processor Plugins)..."
tsc lab5/app.ts --module es6 --target es6
tsc lab5/processors/xml-transform-plugin.ts --module es6 --target es6
tsc lab5/processors/base64-encoder-plugin.ts --module es6 --target es6
tsc lab5/processors/compression-plugin.ts --module es6 --target es6

echo ""
echo "Compiling Lab 6 (Design Patterns)..."
tsc lab6/app.ts --module es6 --target es6

echo ""
echo "==================================="
echo "Compilation complete!"
echo "==================================="
echo ""
echo "To run the labs:"
echo "1. Start a local server:"
echo "   npx http-server -p 8080"
echo ""
echo "2. Open in browser:"
echo "   http://localhost:8080/lab3/"
echo "   http://localhost:8080/lab4/"
echo "   http://localhost:8080/lab5/"
echo "   http://localhost:8080/lab6/"
echo ""
