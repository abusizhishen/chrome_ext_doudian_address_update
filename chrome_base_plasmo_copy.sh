#!/bin/sh

# accept one args
if [ $# -ne 1 ]; then
    echo "Usage: $0 <chrome name>"
    exit 1
fi

# copy /var/www/chrome-ext-base-plasmo dir to /var/www/<chrome name>
# exit if /var/www/<chrome name> already exists
# delete .git .idea and node_modules directories if they exist
# init git repo in /var/www/<chrome name>

CHROME_NAME=$1
CHROME_DIR="/var/www/$CHROME_NAME"
if [ -d "$CHROME_DIR" ]; then
    echo "Directory $CHROME_DIR already exists. Please choose a different name."
    exit 1
fi

# Copy the base directory
cp -r /var/www/chrome-ext-base-plasmo "$CHROME_DIR"

# Remove unwanted directories
rm -rf "$CHROME_DIR/.git" "$CHROME_DIR/.idea" "$CHROME_DIR/node_modules" "$CHROME_DIR/build"
# Initialize a new git repository
cd "$CHROME_DIR"
git init
echo "Chrome extension base directory created at $CHROME_DIR"