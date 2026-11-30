// Tutorials are listed in progression order; each includes ordered steps.
export default [
	{
		id: 'variables-introduction',
		title: 'Introduction to Variables',
		steps: [
			{
				title: 'Introduction to Variables',
				explanation: 'Variables store information in a program. You can use a variable to track how much gold your kingdom has.',
				code: 'gold = 100\nprint(gold)',
			},
			{
				title: 'Updating Variables',
				explanation: 'You can update a variable when its value changes. Here, your kingdom earns 25 gold.',
				code: 'gold = 100\ngold = gold + 25\nprint(gold)',
			},
		],
	},
	{
		id: 'strings-introduction',
		title: 'Introduction to Strings',
		steps: [
			{
				title: 'Storing Text',
				explanation: 'Strings store text. Put quotes around text when assigning it to a variable.',
				code: 'kingdom = "Code Kingdom"\nprint(kingdom)',
			},
		],
	},
	{
		id: 'arithmetic-introduction',
		title: 'Working with Numbers',
		steps: [
			{
				title: 'Adding Resources',
				explanation: 'Use + to add numbers. Python calculates the expression before storing its result.',
				code: 'gold = 100 + 25\nprint(gold)',
			},
			{
				title: 'Spending Resources',
				explanation: 'Use - to subtract numbers. You can use the current value of a variable when calculating its new value.',
				code: 'gold = 150\ngold = gold - 25\nprint(gold)',
			},
		],
	},
	{
		id: 'joining-strings',
		title: 'Joining Strings',
		steps: [
			{
				title: 'Combining Text',
				explanation: 'Use + to join strings. Include spaces inside the quotes wherever you want spaces in the result.',
				code: 'greeting = "Welcome to " + "Code Kingdom"\nprint(greeting)',
			},
			{
				title: 'Using a Kingdom Name',
				explanation: 'You can join text with a variable that already contains a string.',
				code: 'kingdom = "Code Kingdom"\ngreeting = "Welcome to " + kingdom\nprint(greeting)',
			},
		],
	},
	{
		id: 'comparisons-introduction',
		title: 'Comparing Values',
		steps: [
			{
				title: 'True or False',
				explanation: 'A comparison produces True or False in Python. Use == to compare values; a single = assigns a value.',
				code: 'gold = 100\nis_full = gold == 100\nprint(is_full)',
			},
			{
				title: 'Checking a Resource Requirement',
				explanation: 'Use >= to check whether one number is greater than or equal to another.',
				code: 'gold = 100\ncost = 75\ncan_build = gold >= cost\nprint(can_build)',
			},
		],
	},
]
