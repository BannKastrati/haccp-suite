using FluentValidation;
using HaccpSuite.Core.DTOs;

namespace HaccpSuite.Core.Validators
{
    public class HazardDtoValidator : AbstractValidator<HazardDto>
    {
        public HazardDtoValidator()
        {
            RuleFor(h => h.Name)
                .NotEmpty().WithMessage("Hazard name is required")
                .MaximumLength(100);

            RuleFor(h => h.Description)
                .MaximumLength(250);
            RuleFor(h => h.Type).NotEmpty().MaximumLength(50);
            RuleFor(h => h.Severity).InclusiveBetween(1, 5);
            RuleFor(h => h.Likelihood).InclusiveBetween(1, 5);

        }
    }
}
