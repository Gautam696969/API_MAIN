source ~/.bash_profile
sudo pm2 delete all --silent
cd /home/ubuntu/
sudo pm2 start src/server.js -i 0 --log-date-format="YYYY-MM-DD HH:mm Z" --node-args="--max_old_space_size=2048"

