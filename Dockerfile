FROM texlive/texlive:latest
WORKDIR /app

EXPOSE 3000

RUN apt-get update && apt-get install -y \
    npm
RUN npm install npm@latest -g && \
    npm install n -g && \
    n latest

COPY .output .output
# OPENAI_KEY removed from history (secrets must not be committed)
ENV OPENAI_GPT_MODEL o4-mini

CMD [ "node", ".output/server/index.mjs"]