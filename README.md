![Found by Orion](.github/banner.png)

# Found by Orion

Paste a wallet address and see the crypto it left behind, then get it back safely.

**[foundbyorion.com](https://foundbyorion.com)** · [Telegram bot](https://t.me/FoundByOrionBot) · [@FoundbyOrion on X](https://x.com/FoundbyOrion)

## What it checks

- **308 projects**, including token migrations, old exchanges and apps such as Blur, Liquity, Curve and Compound
- **Ethereum validators**, including Kiln, Rocket Pool, Lido and solo validators
- **Bridge withdrawals** on Arbitrum, Optimism, Base and Scroll that were started and never claimed
- **Balances on 11 other chains** you may have stopped using

You can check up to 50 wallets at once and download the results.

## What it does that a checker doesn't

- **Looks for scammers.** It reads the wallet's recent Ethereum history for address poisoning: fake transfers from addresses made to look like ones you use. It shows the real and fake address side by side.
- **Warns before a costly step.** Some claims lose money if done in the wrong order. Skipping the exit request on a Kiln stake can cost about 2.56 ETH for each validator.
- **Puts you in touch with a person** if you'd rather not claim alone.

## How it stays safe

- **Read only.** You never connect a wallet, sign anything or approve anything.
- **You claim it yourself.** Each result links to the project's own contract. The money never passes through us.
- **Claims are tested first.** Where the contract allows it, the site runs the claim as a simulation and tells you if it would fail.
- **No tracking.** The code sets no cookies and stores nothing in your browser.

Your browser sends the address to public blockchain nodes and block explorers to read balances. Their operators can see that request.

## Check it for yourself

This is the code behind the website. It is plain HTML and JavaScript with no build step.

| File | What it does |
| --- | --- |
| `site/index.html` | The page |
| `site/app.js` | Every check, claim test and result |
| `site/data/` | The index of old contracts and the wallets with balances in them |
| `site/_headers` | Security rules the browser enforces |

To run it on your own computer:

```sh
cd site
python3 -m http.server 8000
```

Then open http://localhost:8000.

## What we will never ask for

Your seed phrase, your private key, or a payment before you claim. Anyone who does is stealing, even if they use our name. See [SECURITY.md](SECURITY.md).

## Cost

Checking is free. If we found something for you, a 10% finder's fee is appreciated after you claim. It is your choice, and nothing is taken automatically.

## Credits and licence

Third-party data, code and fonts are listed in [CREDITS.txt](site/CREDITS.txt) and keep their own licences. Everything else is © Found by Orion. It is public so that anyone can check it, and is not licensed for reuse.

Found by Orion is a service of [OrionScope](https://x.com/Orion_Scope).
