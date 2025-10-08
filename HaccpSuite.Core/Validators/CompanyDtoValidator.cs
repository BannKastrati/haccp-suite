using FluentValidation;
using HaccpSuite.Core.DTOs;

namespace HaccpSuite.Core.Validators
{
    public class CompanyDtoValidator : AbstractValidator<CompanyDto>
    {
        public CompanyDtoValidator()
        {
            RuleFor(c => c.Name)
                .NotEmpty().WithMessage("Company name is required")
                .MaximumLength(100);

            RuleFor(c => c.Description)
                .MaximumLength(250);

            RuleFor(c => c.CompanyTypeId)
                .GreaterThan(0).WithMessage("CompanyTypeId must be valid");
        }
    }
}
