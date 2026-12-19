// Injected only by the loopback pilot server. The standalone site has no transport.
window.petIntake = {
  async request(body, key) {
    const response = await fetch("/community/visit", {
      method: "POST",
      headers: { "content-type": "application/json", authorization: "Bearer " + key },
      body: JSON.stringify(body),
      cache: "no-store",
    });
    const value = await response.json();
    if (!response.ok) throw Error(value.error);
    return value;
  },
  async news(place) {
    const r = await fetch("/community/news?place=" + encodeURIComponent(place), {
      cache: "no-store",
    });
    if (!r.ok) throw Error("社区资料暂不可用");
    return r.json();
  },
};
