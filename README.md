# Poker Probability Playground

I want to create a new project called PokerOdds
It's a website where people can leans a bit of combinatorics through poker. 



The website will have a main mode, where:



When you land on the page, you see 5 card placeholders. 



Underneath the cards, there’s a list for all possible hand kinds. The top most with be “Nothing”, below it “Pair”, below it “Two Pairs” etc until “Royal Straight Flush”. Each entry has its title, a counter based on how many such hands have been drawn (see further down), the % of instances of this hand out of the total amount of draws, and an (i) icon to learn more about the hand and combinatorics behind it. 



There’ll be a button “Random Draw”, when clicked the cards will be randomly drawn, and the right hand kind will be incremented. 



There’ll also be an option run multiple times.  Help me come up with a UX that allows the user to run indefinitely - so cards will be drawn continuously until the user stops. While being drawn, the hands drawn will be incremented in the list, and there’ll be a visible counter for how many hands have been drawn so far. But also, there’ll be a way for the user to input a total number of runs, eg 1000, and let the random draw run for that number of times. 



While hands are randomly drawn continuously (where with a limit or indefinitely), consider the following. The UI should stay responsive. The UI should not flicker. The use can control the speed of random draws. There’ll be a selector the user can move, between 10/s to 1000/s. The default will be 100/s. Find the right way to optimize the draws and drawing them. Because this may be faster than the refresh rate of the screen, find an optimal UI solution. The UI must be updated many times a second, but not more than the refresh rate. You don’t need to check the actual refresh rate, just use an industry standard. 



There’ll also be a reset button that clears all the data. 



There’ll also be an export button that saves a CSV with the amount of hands drawn and the breakdown of hands. 



The entire UI will fit above the fold of a reasonably sized screen. Also in a single mobile screen. 



The visual theme should be mathematical and nerdy. 



When clicking the (i) of a hand type, a popup will show, detailing: 

the definition of the hand. 

The etymology of its name, if it’s a non trivial one. 

How many total such hands can exist. 

One in how many draws is expected to have it. 

The % probability. 

A detailed explanation for how this is calculated. The popup will have an easy to see and click X at the top right, and will be scrollable in case more text is needed. 

Let me know if you have any questions.

This project was built with [Lovable](https://lovable.dev).

**Live app**: https://combinatorics-card-crew.lovable.app

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/ec67b69f-df52-47c7-b132-3b2e7504d10b).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
