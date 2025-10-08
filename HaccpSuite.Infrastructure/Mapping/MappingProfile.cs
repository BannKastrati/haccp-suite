using AutoMapper;
using HaccpSuite.Core.DTOs;
using HaccpSuite.Core.Entities;

namespace HaccpSuite.Infrastructure.Mapping
{
    public class MappingProfile : Profile
    {
        public MappingProfile()
        {
            // Company -> DTOs
            CreateMap<Company, CompanyDto>()
                .ForMember(d => d.CompanyTypeName, m => m.MapFrom(s => s.CompanyType != null ? s.CompanyType.Name : null));

            CreateMap<Company, CompanyListItemDto>()
                .ForMember(d => d.CompanyTypeName, m => m.MapFrom(s => s.CompanyType != null ? s.CompanyType.Name : null));

            // DTO -> Company
            // Ignore navigation to avoid accidentally overwriting tracked relations.
            CreateMap<CompanyDto, Company>()
                .ForMember(e => e.CompanyType, m => m.Ignore());

            // CompanyType
            CreateMap<CompanyType, CompanyTypeDto>();
            CreateMap<CompanyTypeDto, CompanyType>();

            // Hazard
            CreateMap<Hazard, HazardDto>();
            CreateMap<HazardDto, Hazard>();

            // CCP
            CreateMap<Ccp, CcpDto>()
                .ForMember(d => d.HazardName, m => m.MapFrom(s => s.Hazard != null ? s.Hazard.Name : null));
            CreateMap<CcpDto, Ccp>()
                .ForMember(e => e.Hazard, m => m.Ignore()); // same reason as above
        }
    }
}
