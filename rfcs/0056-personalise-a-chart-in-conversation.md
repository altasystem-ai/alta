# RFC 0056: A chart is personalised in a conversation

| | |
|---|---|
| State | accepted |
| Format | one field of `alta.chart/0.1` (`personalize`) |
| Issue | none |
| Authors | the maintainers |

## Problem

An install asks its questions before anything runs: what to connect, at what time, with which account. Those answers
are few and fixed, and a form fits them. What the owner wants from the work itself (what a brief talks about, what it
leaves out, its tone) is neither. A list of settings is always too short, and a person who has not seen the result yet
does not know what to answer.

An agent asks such things well. But nothing in a chart says that it should, what it should learn, or where the answer
is kept; and an automation runs in a session of its own, which knows nothing of what was said in a conversation.

## Proposal

Two moments, each with its place in the chart.

1. **Before the install, the configuration**: `needs` and `values`, unchanged.
2. **After it, the personalisation**: `personalize { about, agent? }`. `about` is a text file of the chart: what it does
   by default, what the agent should learn, what it may offer to try. `agent` is an agent of the chart; absent, the
   machine's main agent.

When the chart is Ready for the first time, the engine opens a conversation with that agent and gives it that text. The
agent asks, in its own words, and writes what it learns in a draft. The engine checks the draft and keeps it in one file:
the chart's **preferences**. The engine adds to the message of each automation of the chart the
instruction to follow that file. The owner reads and changes it on the chart's page, or by saying it to the agent at any
time.

It opens by itself once. Without an answer the chart works with its defaults: nothing waits for the conversation, and no
condition of the release depends on it.

## Why text, and one file

The questions are not listed in the chart: an agent that reads a list asks the whole list, even what it already knows.
The answers are not values: a value is typed, chosen in advance, and changes through a new revision of the release. A
text an agent wrote is read by another run of an agent, so text is what both understand.

What must be exact (which sections, in what order, how many pages) is not left to a sentence: the head of the same file
holds it, within what the chart declares ([RFC 0057](0057-what-a-chart-makes.md)).

One file, because two sources end up saying two things. A chart that is personalised has no `value` for what the
conversation settles.

The hour of an automation is the one exception: it stays an answer of the chart, and the conversation changes that
answer, in a new revision. An agent asked for 21:00 used to change the runtime's scheduler alone: the chart's page went
on saying 18:00, and the next update could put it back.

## Why the engine saves it

In a first trial with a real runtime and a small model, the agent said that it had saved the preferences and had written
nothing; asked again, it wrote an invented digest in their place. So the agent never writes the file itself. It writes a
draft, and after its answer the engine checks it, keeps it or not, and tells the agent which.

A second trial gave the agent a command to run for that. The runtime kept its tool that runs commands out of the list the
model reads, and a middling model never found it. So in this conversation the agent needs its file tools only: the engine
puts what may be settled in the context, and runs the check itself. The command stays for the other conversations.

## On a runtime without conversations

The engine opens the conversation through the session verbs of the adapter (alta-runtime §3.5). A runtime whose adapter
does not answer them opens none. The rest holds: the defaults, the file, the page where the owner writes it, the
instruction in each automation.

## What does not change

The questions of the install, the release and its revisions, the conditions, the knowledge of a space
(alta-knowledge-0.1), which is what a team knows and which the owner confirms block by block.

## Left out

Where the file is differs from a value on purpose: it is not in the release record, so a rollback does not change what
the owner asked for. A chart installed in a project (scope `project`) and a bundle are not personalised.
