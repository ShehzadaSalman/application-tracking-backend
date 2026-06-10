function formatZodIssues(issues) {
    return issues.map((issue) => {
        const field = issue.path.join('.');
        return field ? `${field}: ${issue.message}` : issue.message;
    });
}
export async function validateJson(request, schema) {
    let body;
    try {
        body = await request.json();
    }
    catch {
        return { success: false, response: { error: 'Invalid JSON body' } };
    }
    const result = schema.safeParse(body);
    if (!result.success) {
        return {
            success: false,
            response: {
                error: 'Validation failed',
                details: formatZodIssues(result.error.issues),
            },
        };
    }
    return { success: true, data: result.data };
}
