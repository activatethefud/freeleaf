FROM ubuntu:jammy
WORKDIR /app

ENV DEBIAN_FRONTEND=noninteractive

RUN apt-get update && apt-get install -y \
    texlive-xetex \
    && apt-get clean \
    && rm -rf /var/lib/apt/lists/*

COPY .output .output
# OPENAI_KEY removed from history (secrets must not be committed)
ENV OPENAI_GPT_MODEL o4-mini

EXPOSE 3000

CMD ["node", ".output/server/index.mjs"]