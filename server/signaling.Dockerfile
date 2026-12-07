FROM node:22-alpine
WORKDIR /app
COPY server/online-signaling.cjs server/online-matching.cjs server/turn-config.cjs ./server/
ENV PORT=8080 PIU_ONLINE_HOST=0.0.0.0 PIU_SIGNALING_STATIC=false
EXPOSE 8080
USER node
CMD ["node", "server/online-signaling.cjs"]
