using FluentValidation;
using HaccpSuite.Core.DTOs;

namespace HaccpSuite.Core.Validators
{
    public class CcpDtoValidator : AbstractValidator<CcpDto>
    {
        public CcpDtoValidator()
        {
            RuleFor(c => c.Name)
                .NotEmpty().WithMessage("CCP name is required")
                .MaximumLength(100);

            RuleFor(c => c.CriticalLimit)
                .NotEmpty().WithMessage("Critical limit is required");

            RuleFor(c => c.MonitoringProcedure)
                .NotEmpty().WithMessage("Monitoring procedure is required");

            RuleFor(c => c.HazardId)
                .GreaterThan(0).WithMessage("HazardId must be valid");
        }
    }
}
