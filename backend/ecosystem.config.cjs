module.exports = {
  apps: [
    {
      name: "lazyowl-backend",
      script: "./src/server.js",
      instances: "max",           // Scale across all available CPU cores
      exec_mode: "cluster",       // Cluster mode for load balancing
      autorestart: true,          // Restart app if it crashes
      watch: false,               // Disable watch in production to minimize file system overhead
      max_memory_restart: "500M", // Protects against memory leaks by restarting the instance if memory exceeds 500MB
      env_production: {
        NODE_ENV: "production",
        PORT: 5000
      },
      error_file: "./logs/err.log",
      out_file: "./logs/out.log",
      merge_logs: true,
      time: true                  // Add timestamps to log files
    }
  ]
};
