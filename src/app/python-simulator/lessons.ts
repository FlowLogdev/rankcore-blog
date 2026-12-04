type Lesson = {
  title: string;
  task: string;
  starter: string;
  expected: string;
  source: string;
  pythonPackage?: "pandas";
};

export const upstream = "https://github.com/Asabeneh/30-Days-Of-Python";

export const lessons: readonly Lesson[] = [
  {
    "title": "Python basics",
    "task": "Print Ready for Python on its own line.",
    "starter": "message = \"Ready for Python\"\n# Print the message below.\n",
    "expected": "Ready for Python",
    "source": "readme.md"
  },
  {
    "title": "Values and types",
    "task": "Print the total cost of three notebooks priced at 4 each.",
    "starter": "quantity = 3\nunit_price = 4\n# Calculate and print the total.\n",
    "expected": "12",
    "source": "02_Day_Variables_builtin_functions/02_variables_builtin_functions.md"
  },
  {
    "title": "Arithmetic and operators",
    "task": "There are 29 pages and 6 pages fit per batch. Print the number of full batches and the pages left on one line.",
    "starter": "pages = 29\nbatch_size = 6\n# Use floor division and remainder.\n",
    "expected": "4 5",
    "source": "03_Day_Operators/03_operators.md"
  },
  {
    "title": "Working with strings",
    "task": "Trim the whitespace and lowercase the text. Print python lab.",
    "starter": "label = \"  PYTHON LAB  \"\n# Clean up and print the label.\n",
    "expected": "python lab",
    "source": "04_Day_Strings/04_strings.md"
  },
  {
    "title": "Lists",
    "task": "Append 'teal' to the queue and print the last item.",
    "starter": "queue = [\"navy\", \"gold\"]\n# Add teal to the queue.\n",
    "expected": "teal",
    "source": "05_Day_Lists/05_lists.md"
  },
  {
    "title": "Tuples",
    "task": "Unpack the coordinates and print the east value.",
    "starter": "checkpoint = (\"Lake\", 12, 7)\n# Unpack as name, east, north.\n",
    "expected": "12",
    "source": "06_Day_Tuples/06_tuples.md"
  },
  {
    "title": "Sets",
    "task": "Print the number of unique workshop attendees.",
    "starter": "arrivals = [\"Ada\", \"Sam\", \"Ada\", \"Jo\", \"Sam\"]\n# Remove duplicates before counting.\n",
    "expected": "3",
    "source": "07_Day_Sets/07_sets.md"
  },
  {
    "title": "Dictionaries",
    "task": "Print the available inventory for the long cable.",
    "starter": "stock = {\"short cable\": 8, \"long cable\": 3}\n# Look up the requested item.\n",
    "expected": "3",
    "source": "08_Day_Dictionaries/08_dictionaries.md"
  },
  {
    "title": "Conditional logic",
    "task": "Print approved if the score reaches the cutoff. Otherwise print retry.",
    "starter": "score = 82\ncutoff = 80\n# Add an if/else branch.\n",
    "expected": "approved",
    "source": "09_Day_Conditionals/09_conditionals.md"
  },
  {
    "title": "Loops",
    "task": "Sum the readings with a loop and print the total.",
    "starter": "readings = [4, 6, 3]\ntotal = 0\n# Accumulate each reading.\n",
    "expected": "13",
    "source": "10_Day_Loops/10_loops.md"
  },
  {
    "title": "Functions",
    "task": "Complete the function so the result is the supplied Celsius temperature converted to Fahrenheit.",
    "starter": "def fahrenheit(celsius):\n    pass\n\nprint(fahrenheit(20))\n",
    "expected": "68.0",
    "source": "11_Day_Functions/11_functions.md"
  },
  {
    "title": "Standard library modules",
    "task": "Use the math module to print the integer square root of 81.",
    "starter": "import math\n# Look for math.isqrt.\n",
    "expected": "9",
    "source": "12_Day_Modules/12_modules.md"
  },
  {
    "title": "List comprehensions",
    "task": "Create a list of squares for the even numbers and print it.",
    "starter": "numbers = [1, 2, 3, 4, 5]\n# Use one comprehension to filter and square.\n",
    "expected": "[4, 16]",
    "source": "13_Day_List_comprehension/13_list_comprehension.md"
  },
  {
    "title": "Functions as values",
    "task": "Sort the records by score from low to high. Print the name with the lowest score.",
    "starter": "records = [(\"Rae\", 7), (\"Mina\", 2), (\"Sol\", 5)]\n# Use a key function with sorted.\n",
    "expected": "Mina",
    "source": "14_Day_Higher_order_functions/14_higher_order_functions.md"
  },
  {
    "title": "Debugging type errors",
    "task": "Fix the program so it prints a numeric total.",
    "starter": "count = \"8\"\nbonus = 3\nprint(count + bonus)\n",
    "expected": "11",
    "source": "15_Day_Python_type_errors/15_python_type_errors.md"
  },
  {
    "title": "Dates and time",
    "task": "Print the number of days between the two dates.",
    "starter": "from datetime import date\n\nstart = date(2026, 4, 3)\nend = date(2026, 4, 8)\n# Subtract the dates and read the duration in days.\n",
    "expected": "5",
    "source": "16_Day_Python_date_time/16_python_datetime.md"
  },
  {
    "title": "Handling exceptions",
    "task": "Catch the error from int(raw) and print a helpful word: invalid.",
    "starter": "raw = \"three\"\n# Wrap the conversion in try/except ValueError.\nnumber = int(raw)\nprint(number)\n",
    "expected": "invalid",
    "source": "17_Day_Exception_handling/17_exception_handling.md"
  },
  {
    "title": "Regular expressions",
    "task": "Find and print the four-digit order number.",
    "starter": "import re\n\nlog = \"receipt order=4832 status=ok\"\n# Search for digits immediately after order=.\n",
    "expected": "4832",
    "source": "18_Day_Regular_expressions/18_regular_expressions.md"
  },
  {
    "title": "Working with files",
    "task": "Read the generated file and print the number of lines.",
    "starter": "from pathlib import Path\n\nfile = Path(\"notes.txt\")\nfile.write_text(\"oak\\nmaple\\nbirch\\n\")\n# Read and count the lines.\n",
    "expected": "3",
    "source": "19_Day_File_handling/19_file_handling.md"
  },
  {
    "title": "Package requirements",
    "task": "Extract and print the package name from this pinned dependency. This exercise uses text and requires no installation.",
    "starter": "requirement = \"example-tools==2.1.0\"\n# Split the name and version at ==.\n",
    "expected": "example-tools",
    "source": "20_Day_Python_package_manager/20_python_package_manager.md"
  },
  {
    "title": "Classes and objects",
    "task": "Implement add so the instance stores an increasing count, then run the example.",
    "starter": "class Counter:\n    def __init__(self):\n        self.count = 0\n\n    def add(self, amount):\n        pass\n\ncounter = Counter()\ncounter.add(2)\ncounter.add(5)\nprint(counter.count)\n",
    "expected": "7",
    "source": "21_Day_Classes_and_objects/21_classes_and_objects.md"
  },
  {
    "title": "Parsing HTML",
    "task": "Feed the sample HTML into the parser and print the number of product headings. This lab uses local HTML.",
    "starter": "from html.parser import HTMLParser\n\nclass ProductParser(HTMLParser):\n    count = 0\n\n    def handle_starttag(self, tag, attrs):\n        if tag == \"h2\":\n            self.count += 1\n\nfixture = \"<h2>Notebook</h2><p>In stock</p><h2>Calendar</h2>\"\nparser = ProductParser()\n# Feed the fixture and print parser.count.\n",
    "expected": "2",
    "source": "22_Day_Web_scraping/22_web_scraping.md"
  },
  {
    "title": "Environment settings",
    "task": "Load the simulated project setting with a default. Print the configured mode. Virtual environment creation belongs in a local terminal.",
    "starter": "settings = {\"APP_MODE\": \"practice\"}\n# Read APP_MODE with a fallback of production.\n",
    "expected": "practice",
    "source": "23_Day_Virtual_environment/23_virtual_environment.md"
  },
  {
    "title": "Summary statistics",
    "task": "Use statistics to compute and print the median reading.",
    "starter": "from statistics import median\n\nreadings = [9, 3, 5, 1, 7]\n# Print the median.\n",
    "expected": "5",
    "source": "24_Day_Statistics/24_statistics.md"
  },
  {
    "title": "Tabular data with pandas",
    "task": "Select the units column and print its sum. This lesson loads pandas on first run.",
    "starter": "import pandas as pd\n\nframe = pd.DataFrame({\"name\": [\"Hillside\", \"Lakeside\"], \"units\": [4, 9]})\n# Print the sum of the units column.\n",
    "expected": "13",
    "source": "25_Day_Pandas/25_pandas.md",
    "pythonPackage": "pandas"
  },
  {
    "title": "Web response basics",
    "task": "Complete the route function so /health returns status 200 and body OK. This lab calls the function directly.",
    "starter": "def response(path):\n    return (404, \"Missing\")\n\nstatus, body = response(\"/health\")\nprint(status, body)\n",
    "expected": "200 OK",
    "source": "26_Day_Python_web/26_python_web.md"
  },
  {
    "title": "Document queries",
    "task": "Count documents with an active state. This lab uses in-memory records.",
    "starter": "documents = [{\"state\": \"active\"}, {\"state\": \"closed\"}, {\"state\": \"active\"}]\n# Filter the documents, then print the count.\n",
    "expected": "2",
    "source": "27_Day_Python_with_mongodb/27_python_with_mongodb.md"
  },
  {
    "title": "Consuming JSON APIs",
    "task": "Read the JSON sample and print the region from its data object. This lab uses a local response fixture.",
    "starter": "import json\n\nbody = '{\"data\":{\"region\":\"north\",\"units\":6}}'\n# Parse the JSON and extract the region.\n",
    "expected": "north",
    "source": "28_Day_API/28_API.md"
  },
  {
    "title": "Designing API responses",
    "task": "Return a success response with the requested value. This lab tests the handler without hosting a server.",
    "starter": "def lookup(key):\n    stock = {\"pen\": 6}\n    if key not in stock:\n        return {\"status\": 404, \"units\": None}\n    # Return a mapping with status 200 and the requested units.\n\nresult = lookup(\"pen\")\nprint(result[\"status\"], result[\"units\"])\n",
    "expected": "200 6",
    "source": "29_Day_Building_API/29_building_API.md"
  },
  {
    "title": "Final lab project",
    "task": "Build an order summary. Filter to paid orders and print the total revenue.",
    "starter": "orders = [\n    {\"status\": \"paid\", \"total\": 7},\n    {\"status\": \"pending\", \"total\": 9},\n    {\"status\": \"paid\", \"total\": 8},\n]\n# Sum only the paid totals.\n",
    "expected": "15",
    "source": "30_Day_Conclusions/30_conclusions.md"
  }
];
