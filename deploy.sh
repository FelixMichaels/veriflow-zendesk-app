#!/bin/bash

# VeriFlow Zendesk App - Native Version Deployment Script
# This script packages the native-styled app for deployment to Zendesk

echo "🚀 Packaging VeriFlow Zendesk App (Native Styling)..."

# Set variables
APP_NAME="veriflow-zendesk-app-native"
VERSION="1.0.2"
BUILD_DIR="build"
PACKAGE_NAME="${APP_NAME}-v${VERSION}.zip"

# Clean previous build
echo "📁 Cleaning previous build..."
rm -rf $BUILD_DIR
rm -f $PACKAGE_NAME

# Create build directory
echo "📁 Creating build directory..."
mkdir -p $BUILD_DIR

# Copy app files
echo "📋 Copying app files..."
cp manifest.json $BUILD_DIR/
cp -r assets $BUILD_DIR/
cp -r translations $BUILD_DIR/

# Create package
echo "📦 Creating package..."
cd $BUILD_DIR
zip -r ../$PACKAGE_NAME . -x "*.DS_Store" "*/.*"
cd ..

# Clean up build directory
echo "🧹 Cleaning up..."
rm -rf $BUILD_DIR

# Show results
echo "✅ Package created successfully!"
echo "📦 Package: $PACKAGE_NAME"
echo "📏 Size: $(du -h $PACKAGE_NAME | cut -f1)"
echo ""
echo "🚀 Ready for upload to Zendesk!"
echo "   Go to Admin Center → Apps and integrations → Zendesk Support apps"
echo "   Click 'Upload private app' and select: $PACKAGE_NAME"
echo ""
echo "📚 Next steps:"
echo "   1. Upload the package to Zendesk"
echo "   2. Configure app settings (VeriFlow API URL)"
echo "   3. Install the app in your Zendesk instance"
echo "   4. Test with a sample ticket"
echo ""
echo "🎨 This version uses native Zendesk styling for better integration!"
