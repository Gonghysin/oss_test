#!/bin/bash
pm2 restart ecosystem.config.js
echo "服务已重启"
pm2 status
