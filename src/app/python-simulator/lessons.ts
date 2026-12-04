type Lesson = {
  title: string;
  task: string;
  starter: string;
  expected: string;
  pythonPackage?: "pandas";
};

export const lessons: readonly Lesson[] = [
  {
    "title": "Python basics",
    "task": "Print Ready for Python on its own line.",
    "starter": "message = \"Ready for Python\"\n# Print the message below.\n",
    "expected": "Ready for Python"
  },
  {
    "title": "Values and types",
    "task": "Print the total cost of three notebooks priced at 4 each.",
    "starter": "quantity = 3\nunit_price = 4\n# Calculate and print the total.\n",
    "expected": "12"
  },
  {
    "title": "Arithmetic and operators",
    "task": "There are 29 pages and 6 pages fit per batch. Print the number of full batches and the pages left on one line.",
    "starter": "pages = 29\nbatch_size = 6\n# Use floor division and remainder.\n",
    "expected": "4 5"
  },
  {
    "title": "Working with strings",
    "task": "Trim the whitespace and lowercase the text. Print python lab.",
    "starter": "label = \"  PYTHON LAB  \"\n# Clean up and print the label.\n",
    "expected": "python lab"
  },
  {
    "title": "Lists",
    "task": "Append 'teal' to the queue and print the last item.",
    "starter": "queue = [\"navy\", \"gold\"]\n# Add teal to the queue.\n",
    "expected": "teal"
  },
  {
    "title": "Tuples",
    "task": "Unpack the coordinates and print the east value.",
    "starter": "checkpoint = (\"Lake\", 12, 7)\n# Unpack as name, east, north.\n",
    "expected": "12"
  },
  {
    "title": "Sets",
    "task": "Print the number of unique workshop attendees.",
    "starter": "arrivals = [\"Ada\", \"Sam\", \"Ada\", \"Jo\", \"Sam\"]\n# Remove duplicates before counting.\n",
    "expected": "3"
  },
  {
    "title": "Dictionaries",
    "task": "Print the available inventory for the long cable.",
    "starter": "stock = {\"short cable\": 8, \"long cable\": 3}\n# Look up the requested item.\n",
    "expected": "3"
  },
  {
    "title": "Conditional logic",
    "task": "Print approved if the score reaches the cutoff. Otherwise print retry.",
    "starter": "score = 82\ncutoff = 80\n# Add an if/else branch.\n",
    "expected": "approved"
  },
  {
    "title": "Loops",
    "task": "Sum the readings with a loop and print the total.",
    "starter": "readings = [4, 6, 3]\ntotal = 0\n# Accumulate each reading.\n",
    "expected": "13"
  },
  {
    "title": "Functions",
    "task": "Complete the function so the result is the supplied Celsius temperature converted to Fahrenheit.",
    "starter": "def fahrenheit(celsius):\n    pass\n\nprint(fahrenheit(20))\n",
    "expected": "68.0"
  },
  {
    "title": "Standard library modules",
    "task": "Use the math module to print the integer square root of 81.",
    "starter": "import math\n# Look for math.isqrt.\n",
    "expected": "9"
  },
  {
    "title": "List comprehensions",
    "task": "Create a list of squares for the even numbers and print it.",
    "starter": "numbers = [1, 2, 3, 4, 5]\n# Use one comprehension to filter and square.\n",
    "expected": "[4, 16]"
  },
  {
    "title": "Functions as values",
    "task": "Sort the records by score from low to high. Print the name with the lowest score.",
    "starter": "records = [(\"Rae\", 7), (\"Mina\", 2), (\"Sol\", 5)]\n# Use a key function with sorted.\n",
    "expected": "Mina"
  },
  {
    "title": "Debugging type errors",
    "task": "Fix the program so it prints a numeric total.",
    "starter": "count = \"8\"\nbonus = 3\nprint(count + bonus)\n",
    "expected": "11"
  },
  {
    "title": "Dates and time",
    "task": "Print the number of days between the two dates.",
    "starter": "from datetime import date\n\nstart = date(2026, 4, 3)\nend = date(2026, 4, 8)\n# Subtract the dates and read the duration in days.\n",
    "expected": "5"
  },
  {
    "title": "Handling exceptions",
    "task": "Catch the error from int(raw) and print a helpful word: invalid.",
    "starter": "raw = \"three\"\n# Wrap the conversion in try/except ValueError.\nnumber = int(raw)\nprint(number)\n",
    "expected": "invalid"
  },
  {
    "title": "Regular expressions",
    "task": "Find and print the four-digit order number.",
    "starter": "import re\n\nlog = \"receipt order=4832 status=ok\"\n# Search for digits immediately after order=.\n",
    "expected": "4832"
  },
  {
    "title": "Working with files",
    "task": "Read the generated file and print the number of lines.",
    "starter": "from pathlib import Path\n\nfile = Path(\"notes.txt\")\nfile.write_text(\"oak\\nmaple\\nbirch\\n\")\n# Read and count the lines.\n",
    "expected": "3"
  },
  {
    "title": "Package requirements",
    "task": "Extract and print the package name from this pinned dependency. This exercise uses text and requires no installation.",
    "starter": "requirement = \"example-tools==2.1.0\"\n# Split the name and version at ==.\n",
    "expected": "example-tools"
  },
  {
    "title": "Classes and objects",
    "task": "Implement add so the instance stores an increasing count, then run the example.",
    "starter": "class Counter:\n    def __init__(self):\n        self.count = 0\n\n    def add(self, amount):\n        pass\n\ncounter = Counter()\ncounter.add(2)\ncounter.add(5)\nprint(counter.count)\n",
    "expected": "7"
  },
  {
    "title": "Parsing HTML",
    "task": "Feed the sample HTML into the parser and print the number of product headings. This lab uses local HTML.",
    "starter": "from html.parser import HTMLParser\n\nclass ProductParser(HTMLParser):\n    count = 0\n\n    def handle_starttag(self, tag, attrs):\n        if tag == \"h2\":\n            self.count += 1\n\nfixture = \"<h2>Notebook</h2><p>In stock</p><h2>Calendar</h2>\"\nparser = ProductParser()\n# Feed the fixture and print parser.count.\n",
    "expected": "2"
  },
  {
    "title": "Environment settings",
    "task": "Load the simulated project setting with a default. Print the configured mode. Virtual environment creation belongs in a local terminal.",
    "starter": "settings = {\"APP_MODE\": \"practice\"}\n# Read APP_MODE with a fallback of production.\n",
    "expected": "practice"
  },
  {
    "title": "Summary statistics",
    "task": "Use statistics to compute and print the median reading.",
    "starter": "from statistics import median\n\nreadings = [9, 3, 5, 1, 7]\n# Print the median.\n",
    "expected": "5"
  },
  {
    "title": "Tabular data with pandas",
    "task": "Select the units column and print its sum. This lesson loads pandas on first run.",
    "starter": "import pandas as pd\n\nframe = pd.DataFrame({\"name\": [\"Hillside\", \"Lakeside\"], \"units\": [4, 9]})\n# Print the sum of the units column.\n",
    "expected": "13",
    "pythonPackage": "pandas"
  },
  {
    "title": "Web response basics",
    "task": "Complete the route function so /health returns status 200 and body OK. This lab calls the function directly.",
    "starter": "def response(path):\n    return (404, \"Missing\")\n\nstatus, body = response(\"/health\")\nprint(status, body)\n",
    "expected": "200 OK"
  },
  {
    "title": "Document queries",
    "task": "Count documents with an active state. This lab uses in-memory records.",
    "starter": "documents = [{\"state\": \"active\"}, {\"state\": \"closed\"}, {\"state\": \"active\"}]\n# Filter the documents, then print the count.\n",
    "expected": "2"
  },
  {
    "title": "Consuming JSON APIs",
    "task": "Read the JSON sample and print the region from its data object. This lab uses a local response fixture.",
    "starter": "import json\n\nbody = '{\"data\":{\"region\":\"north\",\"units\":6}}'\n# Parse the JSON and extract the region.\n",
    "expected": "north"
  },
  {
    "title": "Designing API responses",
    "task": "Return a success response with the requested value. This lab tests the handler without hosting a server.",
    "starter": "def lookup(key):\n    stock = {\"pen\": 6}\n    if key not in stock:\n        return {\"status\": 404, \"units\": None}\n    # Return a mapping with status 200 and the requested units.\n\nresult = lookup(\"pen\")\nprint(result[\"status\"], result[\"units\"])\n",
    "expected": "200 6"
  },
  {
    "title": "Final lab project",
    "task": "Build an order summary. Filter to paid orders and print the total revenue.",
    "starter": "orders = [\n    {\"status\": \"paid\", \"total\": 7},\n    {\"status\": \"pending\", \"total\": 9},\n    {\"status\": \"paid\", \"total\": 8},\n]\n# Sum only the paid totals.\n",
    "expected": "15"
  }
];
