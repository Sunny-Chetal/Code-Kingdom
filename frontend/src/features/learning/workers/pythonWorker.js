// Reference: (https://pyodide.org/en/stable/usage/webworker.html)
import {loadPyodide, version} from 'pyodide'

// Load the Python runtime once when the worker starts.
// Reference: (https://pyodide.org/en/stable/usage/api/js-api.html)
const pythonReady = loadPyodide({
	indexURL: `https://cdn.jsdelivr.net/pyodide/v${version}/full/`,
})

pythonReady
	.then(() => {
		self.postMessage({type: 'ready'})
	})
	.catch(error => {
		self.postMessage({type: 'error', message: error.message})
	})

// Run code received from the editor and collect its printed output.
self.onmessage = async event => {
	if (event.data.type !== 'run') {
		return
	}

	const output = [] // Collects printed lines for this run.

	try {
		const python = await pythonReady

		// Give each run its own variables.
		const globals = python.toPy({__name__: '__main__'})
		const checks = event.data.checks // Requirements supplied by the current challenge.
		python.setStdout({
			batched: text => output.push(text), // Receives printed output one line at a time.
		})

		let isCorrect = null // Runs without challenge checks remain ungraded.
		const feedback = [] // Focused hints for challenge checks that did not pass.

		try {
			await python.runPythonAsync(event.data.code, {globals})

			if (checks) {
				// Inspect the code separately from the student's execution variables.
				const inspectionGlobals = python.toPy({
					source: event.data.code,
					required_names: checks.printedVariables ?? [], // Defaults to no required printed variables.
				})

				let structureMatches // Stores the Python structure check as a JavaScript boolean.

				try {
					structureMatches = await python.runPythonAsync(
						// This is all green because it's Python code being read inside of JavaScript
						`
import ast # Reads Python code as a tree of statements and expressions.

def check_structure(source, required_names): # Checks simple assignments and direct print calls.
    if not required_names: # Skip structural requirements when none are configured.
        return True

    assigned = set() # Unique variable names assigned so far.
    printed = set() # Assigned variables used directly as print arguments.

    # Reference: (https://docs.python.org/3/library/ast.html)
    for statement in ast.parse(source).body: # Inspect top-level statements in source order.
        if isinstance(statement, ast.Assign):
            for target in statement.targets:
                if not isinstance(target, ast.Name): # Only simple variable targets are supported.
                    return False
                assigned.add(target.id)

        elif isinstance(statement, ast.AugAssign):
            # Allow updates such as += only after the variable is assigned.
            if not isinstance(statement.target, ast.Name):
                return False
            if statement.target.id not in assigned:
                return False

        elif isinstance(statement, ast.Expr):
            call = statement.value # An expression statement may contain a function call.

            if not (
                isinstance(call, ast.Call)
                and isinstance(call.func, ast.Name)
                and call.func.id == "print"
            ):
                return False

            for argument in call.args: # Count named arguments only after their assignment.
                if isinstance(argument, ast.Name) and argument.id in assigned:
                    printed.add(argument.id)

        else:
            return False

    return all(name in printed for name in required_names) # Every required name must qualify.

check_structure(source, required_names)
`, {globals: inspectionGlobals})
				} finally {
					inspectionGlobals.destroy() // Releases the temporary Python inspection namespace.
				}
				// Compare each required variable and keep names for focused feedback.
				const incorrectVariables = []
				for (const [name, expectedValue] of Object.entries(checks.variables ?? {})) {
					if (!globals.has(name)) {
						incorrectVariables.push(name)
						continue
					}

					const actualValue = globals.get(name)
					try {
						if (actualValue !== expectedValue) {
							incorrectVariables.push(name)
						}
					} finally {
						// Release Python objects returned through Pyodide.
						actualValue?.destroy?.()
					}
				}
				const variablesMatch = incorrectVariables.length === 0

				const outputMatches = output.join('\n').trim() === checks.output
				isCorrect = structureMatches && variablesMatch && outputMatches // All three checks must pass.

				if (!isCorrect) {
					if (!structureMatches) {
						const requiredNames = checks.printedVariables ?? []
						feedback.push(
							requiredNames.length
								? `Make sure you assign and print ${requiredNames.join(', ')}.`
								: 'Check that your code follows the challenge instructions.'
						)
					}
					if (incorrectVariables.length) {
						feedback.push(`Check the value stored in ${incorrectVariables.join(', ')}.`)
					}
					if (!outputMatches) {
						feedback.push('Compare your output with the requested result, including spacing and capitalization.')
					}
				}
			}
		} finally {
			globals.destroy() // Releases this run's Python variables, even after an error.
		}

		self.postMessage({
			type: 'result',
			output: output.join('\n'),
			isCorrect,
			feedback,
		})
	} catch (error) {
		self.postMessage({
			type: 'run-error',
			message: error.message,
			output: output.join('\n'),
		})
	}
}
