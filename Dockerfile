FROM node:20-slim
WORKDIR /app

RUN apt-get update && apt-get install -y \
    texlive-xetex \
    && apt-get clean \
    && rm -rf /var/lib/apt/lists/*

COPY .output .output

EXPOSE 3000

CMD ["node", ".output/server/index.mjs"]