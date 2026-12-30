# Days left: redesign plan

Status: approved on 30 December 2026. Mockups: "Budget app redesign concepts" canvas, row 1.

## Why

The app looks dated and its dashboard lists totals without saying what they mean for today. The new design opens with one answer: how much you can spend per day until the month ends.

**Goals:** a new look on every page, in light and dark, on phone and desktop; its own logo and favicon; the daily figure on the overview.

**Not included:** database changes, new pages, per-category budgets, recurring bills, or building the unfinished features (import, change password, two-factor, notifications, delete account).

**It has failed if** something you can do today is lost, or the daily figure is wrong or misleading.

## Approaches considered

| Approach | Trade-off |
|---|---|
| **Days left (chosen)** | Answers "can I spend this today?". Depends on income being entered. |
| Note | Best at showing where money goes. Gets busy with many categories. |
| Khata | Best for reading every entry. Densest, most traditional. |

To build it, we restyle the existing shared pieces (colours, buttons, cards, inputs) and then go page by page. A new component library or a rewrite would add risk without changing what you see.

## The daily figure

**Left** = this month's income minus this month's expenses. **Per day** = left ÷ days remaining, counting today, rounded down to a whole rupee. Days and months follow Pakistan time.

- Expenses dated later this month are already subtracted. Adding a coming bill with its future date sets that money aside.
- Income dated later this month counts as well, as it already does in the app's totals.
- Loans and savings goals do not change the figure. They appear beside it.
- Salary that arrives a few days early counts in the month of its date. Date it the 1st to use it for the new month.

| Situation | What the panel says |
|---|---|
| Normal | "Rs 5,493 a day" / "is what you can spend for the 14 days left this month." |
| Last day | "Rs 5,493 today" / "is what you have left on the last day of the month." |
| Nothing left | "Rs 0 a day" / "You have spent everything that came in this month." |
| Overspent | "Rs 3,200 over" / "You have spent more than came in this month." |
| No income yet | "Add this month's income" / "Then you'll see what you can spend each day." with an Add income button. Shown whenever income is zero, with "Rs 4,200 spent so far" added if there are expenses |
| Could not load | The current "Could not load" message and Try again button |

**Bars:** one per day. Past days show the balance at the end of that day, today is marigold and shows the full amount left (including entries dated later), and later days step down evenly to zero. A balance below zero shows as the smallest bar. With no income yet, the bars are hidden.

## Look

| | Light | Dark |
|---|---|---|
| Page | Mist `#EDF3F1` | `#0B2526` |
| Cards, menus | White | `#143536` |
| Text / quiet text | `#12302F` / `#4C6968` | `#E4EFEC` / `#A3BFBB` |
| Main panel | Peacock `#0E4A4B` | Peacock `#0E4A4B` |
| Main button in forms | Peacock, white text | Marigold, dark text |
| "Add" buttons, today | Marigold `#F5AE3D`, dark text | Same |
| Money in | `#0F6B45` | `#6FD3A0` |

- **Money out uses the normal text colour.** Red is kept for errors, deleting, overspending and overdue loans, so it means something when it appears.
- **Type:** Onest replaces Geist everywhere, with equal-width digits so amounts line up.
- **Shape:** 28px corners on the main panel, 18px on cards, 12–14px on buttons and inputs. No shadows on cards.
- **Logo:** a crescent holding a coin, next to "Budget PKR". Used in the menu, the login page, the browser tab (`favicon.ico` and an SVG icon) and the iPhone home-screen icon.
- **Dates** read "18 Dec 2026" instead of 12/18/2026.

## Pages

Every field and action you have today stays, including notes, interest rate, payment history and exports.

- **Menu, desktop:** left side, same eight links, with "Dashboard" renamed "Overview". Theme switch, email and sign out stay at the bottom.
- **Menu, phone and tablet:** a bottom bar with Overview, Expenses, Add, Loans and More. More opens the other pages, theme switch and sign out. Add works from every page.
- **Overview:** daily panel; where it went (top five categories, the rest grouped as "Other"); latest five entries; coming up (overdue loans first, then loans by due date, then the savings goal closest to done; three items at most, and finished loans and goals are left out).
- **Income, Expenses:** a slim summary line replaces the three cards. Entries are grouped by date in one list.
- **Loans:** two totals, owed to you and you owe, then one row per loan with progress, due date and an overdue label.
- **Savings:** one card per goal with progress and target date.
- **Categories:** a simple list with edit and delete.
- **Reports:** same figures, month picker and exports. The pie chart becomes bars, which are easier to compare. It also gains the "compared with last month" figures from the old dashboard.
- **Settings:** same sections. Controls that do nothing yet are switched off and labelled "Not available yet".
- **Login and sign up:** logo, form and the same messages.
- **Pop-ups:** adding a transaction, loan payments and delete confirmations share one style, close with Escape and keep keyboard focus inside.

Moved off the overview, still in Reports: net position, savings rate, income and expense totals with their change. Average expense stays on Expenses. "Total transactions" and "categories used" are dropped from the overview.

## Quality bar

- Text contrast of at least 4.5:1 in both themes, visible keyboard focus, 44px touch targets on phones, reduced motion respected.
- No flash of the light theme when opening in dark.
- Figures stay on screen while they refresh, instead of blinking to grey blocks.

## Build order

1. Colours, type, logo, favicon and shared pieces.
2. Menus and login.
3. The daily calculation, with small automated checks for every situation in the table above, then the overview.
4. Income, Expenses, Categories.
5. Loans, Savings.
6. Reports, Settings.
7. Full check: every add, edit and delete against a temporary local database; every page at 390, 768 and 1280px in both themes; a production build.

The app keeps working after each step. Work stays on your Mac: nothing is committed, pushed or published without your go-ahead.

## Left to the builder

Exact spacing, icon choices, loading placeholders, and how files are split.
